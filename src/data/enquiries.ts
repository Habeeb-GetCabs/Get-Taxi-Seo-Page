// Pure enquiry validation, schema, idempotency, and summary helpers.
// Persistent storage is provided by Cloud Firestore via src/server/enquiriesService.ts.
import { createHash, randomBytes } from "crypto";
import { CALL_PHONE_DISPLAY, PHONE_NUMBER } from "./contact.ts";

export const ENQUIRY_STATUSES = [
  "received",
  "pending",
  "contacted",
  "converted",
  "failed",
] as const;

export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const ENQUIRY_SOURCE_FORMS = [
  "contact-booking-form",
  "place-enquiry-form",
  "mmt-planner-form",
  "api",
] as const;

export type EnquirySourceForm = (typeof ENQUIRY_SOURCE_FORMS)[number];

export interface EnquiryAttribution {
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  landing_page?: string;
  original_enquiry_timestamp?: string;
}

export interface EnquiryStatusHistoryItem {
  status: EnquiryStatus;
  at: string;
  note?: string;
}

export interface EnquiryRecord {
  leadId: string;
  idempotencyKey: string;
  sourceForm: EnquirySourceForm;
  pagePath: string;
  placeName?: string;
  customerName?: string;
  customerPhone?: string;
  pickup: string;
  destination: string;
  stops: string[];
  tripType: string;
  duration: string;
  vehicle: string;
  travelDate: string;
  returnDate: string;
  pickupTime: string;
  passengers: number;
  luggage: string;
  notes: string;
  attribution?: EnquiryAttribution;
  status: EnquiryStatus;
  statusNote?: string;
  statusHistory: EnquiryStatusHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ValidatedEnquiryInput {
  sourceForm: EnquirySourceForm;
  pagePath: string;
  placeName?: string;
  customerName?: string;
  customerPhone?: string;
  pickup: string;
  destination: string;
  stops: string[];
  tripType: string;
  duration: string;
  vehicle: string;
  travelDate: string;
  returnDate: string;
  pickupTime: string;
  passengers: number;
  luggage: string;
  notes: string;
  attribution?: EnquiryAttribution;
  clientIdempotencyKey?: string;
}

export function isEnquiryStatus(value: unknown): value is EnquiryStatus {
  return typeof value === "string" && (ENQUIRY_STATUSES as readonly string[]).includes(value);
}

export function sanitizeText(val: unknown, maxLen = 240): string {
  if (typeof val !== "string") return "";
  return val.replace(/[\r\n\t<>]/g, " ").trim().slice(0, maxLen);
}

export function sanitizePagePath(val: unknown): string {
  if (typeof val !== "string") return "/";
  const clean = sanitizeText(val, 200).split(/[?#]/, 1)[0];
  return clean.startsWith("/") ? clean : "/";
}

export function sanitizePhone(val: unknown): string {
  if (typeof val !== "string") return "";
  return val.trim().replace(/[^\d+\s\-()]/g, "").slice(0, 24);
}

export function isValidPhoneDigits(phone: string): boolean {
  if (!phone) return true;
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

export function sanitizeAttribution(raw: unknown): EnquiryAttribution | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const src = raw as Record<string, unknown>;
  const out: EnquiryAttribution = {};

  const looksLikePii = (value: string) => {
    if (value.includes("@")) return true;
    const digits = value.replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 15 && /^[+\d\s\-().]+$/.test(value);
  };

  for (const key of ["gclid", "gbraid", "wbraid"] as const) {
    const val = typeof src[key] === "string" ? src[key].trim().slice(0, 150) : "";
    if (val && /^[a-zA-Z0-9._-]+$/.test(val)) out[key] = val;
  }
  for (const key of ["utm_source", "utm_medium", "utm_campaign"] as const) {
    const val = sanitizeText(src[key], key === "utm_campaign" ? 120 : 100);
    if (val && !looksLikePii(val)) out[key] = val;
  }
  if (typeof src.landing_page === "string") {
    const cleanPath = sanitizeText(src.landing_page, 200).split(/[?#]/, 1)[0];
    if (cleanPath.startsWith("/") && !looksLikePii(cleanPath)) out.landing_page = cleanPath;
  }
  if (typeof src.original_enquiry_timestamp === "string") {
    const ts = src.original_enquiry_timestamp.trim().slice(0, 40);
    if (/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(ts)) out.original_enquiry_timestamp = ts;
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

export function validateAndNormalizeEnquiryInput(
  rawBody: unknown,
): { ok: true; data: ValidatedEnquiryInput } | { ok: false; error: string } {
  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return { ok: false, error: "Invalid request payload. Please provide enquiry details." };
  }

  const body = rawBody as Record<string, unknown>;
  const rawSource = typeof body.sourceForm === "string" ? body.sourceForm.trim() : "api";
  const sourceForm: EnquirySourceForm = (ENQUIRY_SOURCE_FORMS as readonly string[]).includes(rawSource)
    ? (rawSource as EnquirySourceForm)
    : "api";

  const pickup = sanitizeText(body.pickup, 200);
  const destination = sanitizeText(body.destination || body.drop, 200);
  if (!pickup || !destination) {
    return { ok: false, error: "Both Pickup location and Destination are required." };
  }

  const customerName = sanitizeText(body.customerName || body.name, 120);
  const customerPhone = sanitizePhone(body.customerPhone || body.phone);
  if (customerPhone && !isValidPhoneDigits(customerPhone)) {
    return { ok: false, error: "Please enter a valid contact phone number (7 to 15 digits)." };
  }

  if (sourceForm === "contact-booking-form" && (!customerName || !customerPhone)) {
    return { ok: false, error: "Name and phone number are required to submit a booking enquiry." };
  }

  const travelDate = sanitizeText(body.travelDate || "Flexible", 40);
  const returnDate = sanitizeText(body.returnDate || "", 40);
  if (
    travelDate &&
    returnDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(travelDate) &&
    /^\d{4}-\d{2}-\d{2}$/.test(returnDate) &&
    returnDate < travelDate
  ) {
    return { ok: false, error: "Return date cannot be earlier than the travel start date." };
  }

  const rawPassengers = Number(body.passengers ?? 2);
  const passengers = Number.isFinite(rawPassengers)
    ? Math.min(50, Math.max(1, Math.round(rawPassengers)))
    : 2;

  const rawStops = Array.isArray(body.stops) ? body.stops : [];
  const stops = rawStops
    .map((s: unknown) => sanitizeText(s, 140))
    .filter(Boolean)
    .slice(0, 15);

  const rawClientIdem = typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "";
  const clientIdempotencyKey = /^idem_[a-zA-Z0-9_-]{12,100}$/.test(rawClientIdem)
    ? rawClientIdem
    : undefined;

  const placeName = sanitizeText(body.placeName || "", 160);

  return {
    ok: true,
    data: {
      sourceForm,
      pagePath: sanitizePagePath(body.pagePath),
      ...(placeName ? { placeName } : {}),
      ...(customerName ? { customerName } : {}),
      ...(customerPhone ? { customerPhone } : {}),
      pickup,
      destination,
      stops,
      tripType: sanitizeText(body.tripType || "Round-Trip Sightseeing", 100),
      duration: sanitizeText(body.duration || "1 Day", 100),
      vehicle: sanitizeText(body.vehicle || "Executive Sedan", 120),
      travelDate,
      returnDate,
      pickupTime: sanitizeText(body.pickupTime || "Flexible", 40),
      passengers,
      luggage: sanitizeText(body.luggage || "Standard Luggage", 120),
      notes: sanitizeText(body.notes || "", 500),
      attribution: sanitizeAttribution(body.attribution),
      ...(clientIdempotencyKey ? { clientIdempotencyKey } : {}),
    },
  };
}

export function generateServerLeadId(now = new Date()): string {
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, "");
  const rand = randomBytes(4).toString("hex").toUpperCase();
  return `GTK-${ymd}-${rand}`;
}

export function computeEnquiryIdempotencyKey(
  input: ValidatedEnquiryInput,
  nowMs = Date.now(),
): string {
  let basis: string;
  if (input.clientIdempotencyKey) {
    basis = `client:${input.clientIdempotencyKey}`;
  } else {
    // 30-minute UTC bucket prevents accidental duplicate records even without a client key
    const bucket = Math.floor(nowMs / (30 * 60 * 1000));
    basis = [
      "content",
      bucket,
      input.sourceForm,
      input.pickup.toLowerCase(),
      input.destination.toLowerCase(),
      input.stops.join(">").toLowerCase(),
      input.tripType.toLowerCase(),
      input.duration.toLowerCase(),
      input.vehicle.toLowerCase(),
      input.travelDate.toLowerCase(),
      input.returnDate.toLowerCase(),
      input.pickupTime.toLowerCase(),
      String(input.passengers),
      input.luggage.toLowerCase(),
      input.stops.join(">").toLowerCase(),
      (input.customerPhone || "").replace(/\D/g, ""),
      (input.customerName || "").toLowerCase(),
      (input.placeName || "").toLowerCase(),
      input.notes.toLowerCase(),
    ].join("|");
  }
  return createHash("sha256").update(basis).digest("hex");
}

export function buildWhatsappUrlForEnquiry(record: EnquiryRecord): string {
  const lines = [
    `Hello Get Taxi Kovai, I submitted a trip enquiry (Ref: ${record.leadId}):`,
    ...(record.customerName ? [`• Name: ${record.customerName}`] : []),
    ...(record.customerPhone ? [`• Customer Phone: ${record.customerPhone}`] : []),
    ...(record.placeName ? [`• Place: ${record.placeName}`] : []),
    `• Origin / Pickup: ${record.pickup}`,
    `• Destination: ${record.destination}`,
    ...(record.stops.length > 0 ? [`• Ordered Stops: ${record.stops.join(" -> ")}`] : []),
    `• Trip Type: ${record.tripType}`,
    ...(record.duration ? [`• Duration: ${record.duration}`] : []),
    `• Travel Date: ${record.travelDate}${record.returnDate ? ` to ${record.returnDate}` : ""} (${record.pickupTime})`,
    `• Passengers: ${record.passengers} Pax`,
    `• Preferred Vehicle: ${record.vehicle}`,
    ...(record.notes ? [`• Notes: ${record.notes}`] : []),
  ];
  return `https://wa.me/91${PHONE_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildConfirmedDisclaimer(leadId: string): string {
  return `Your enquiry has been saved securely (Ref: ${leadId}). This is an enquiry receipt, not a confirmed taxi booking. Our team must confirm vehicle availability and the final fare. For immediate assistance, message us on WhatsApp or call +91 ${CALL_PHONE_DISPLAY}.`;
}

export function summarizeEnquiries(entries: EnquiryRecord[]) {
  const counts: Record<EnquiryStatus, number> = {
    received: 0,
    pending: 0,
    contacted: 0,
    converted: 0,
    failed: 0,
  };
  for (const entry of entries) {
    if (isEnquiryStatus(entry.status)) counts[entry.status]++;
  }
  return {
    total: entries.length,
    ...counts,
  };
}
