// Transactional Firestore persistence service for customer enquiries.
// Reuses the existing Cloud Firestore database configured in server.ts.
// Never falls back to in-memory fake persistence on database failure.
import type { Firestore } from "@google-cloud/firestore";
import { CALL_PHONE_DISPLAY, CALL_PHONE_TEL } from "../data/contact.ts";
import {
  buildConfirmedDisclaimer,
  buildWhatsappUrlForEnquiry,
  computeEnquiryIdempotencyKey,
  generateServerLeadId,
  isEnquiryStatus,
  sanitizeText,
  summarizeEnquiries,
  validateAndNormalizeEnquiryInput,
  type EnquiryRecord,
  type EnquiryStatus,
} from "../data/enquiries.ts";

export const ENQUIRIES_COLLECTION = "enquiries";
export const ENQUIRY_IDEMPOTENCY_COLLECTION = "enquiryIdempotency";
export const IDEMPOTENCY_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface IdempotencyRecord {
  idempotencyKey: string;
  leadId: string;
  createdAt: string;
  expireAt: Date;
}

export interface EnquiryDocSnapshot<T> {
  exists: boolean;
  data(): T | undefined;
}

export interface EnquiryTransaction {
  getEnquiry(leadId: string): Promise<EnquiryDocSnapshot<EnquiryRecord>>;
  getIdempotency(key: string): Promise<EnquiryDocSnapshot<IdempotencyRecord>>;
  setEnquiry(leadId: string, record: EnquiryRecord): void;
  setIdempotency(key: string, record: IdempotencyRecord): void;
}

export interface EnquiryRepository {
  runTransaction<T>(fn: (tx: EnquiryTransaction) => Promise<T>): Promise<T>;
  listLatest(limit: number): Promise<EnquiryRecord[]>;
}

export function createFirestoreEnquiryRepository(firestore: Firestore): EnquiryRepository {
  const enquiriesCol = firestore.collection(ENQUIRIES_COLLECTION);
  const idemCol = firestore.collection(ENQUIRY_IDEMPOTENCY_COLLECTION);

  return {
    async runTransaction<T>(fn: (tx: EnquiryTransaction) => Promise<T>): Promise<T> {
      return firestore.runTransaction(async (rawTx) => {
        const adapter: EnquiryTransaction = {
          async getEnquiry(leadId: string) {
            const snap = await rawTx.get(enquiriesCol.doc(leadId));
            return { exists: snap.exists, data: () => snap.data() as EnquiryRecord | undefined };
          },
          async getIdempotency(key: string) {
            const snap = await rawTx.get(idemCol.doc(key));
            return { exists: snap.exists, data: () => snap.data() as IdempotencyRecord | undefined };
          },
          setEnquiry(leadId: string, record: EnquiryRecord) {
            rawTx.set(enquiriesCol.doc(leadId), record);
          },
          setIdempotency(key: string, record: IdempotencyRecord) {
            rawTx.set(idemCol.doc(key), record);
          },
        };
        return fn(adapter);
      });
    },
    async listLatest(limit: number): Promise<EnquiryRecord[]> {
      const safeLimit = Math.min(200, Math.max(1, Math.round(limit)));
      const snapshot = await enquiriesCol.orderBy("createdAt", "desc").limit(safeLimit).get();
      return snapshot.docs.map((doc) => doc.data() as EnquiryRecord);
    },
  };
}

export interface PersistEnquiryResult {
  statusCode: number;
  body: Record<string, unknown>;
}

export async function persistEnquiry(
  repo: EnquiryRepository,
  rawBody: unknown,
  options?: { now?: () => Date; generateLeadId?: (now: Date) => string },
): Promise<PersistEnquiryResult> {
  const validated = validateAndNormalizeEnquiryInput(rawBody);
  if ("error" in validated) {
    return {
      statusCode: 400,
      body: {
        ok: false,
        status: "validation_failed",
        persisted: false,
        deliveryConfirmed: false,
        deliveryStatus: "not_persisted",
        error: validated.error,
      },
    };
  }

  const input = validated.data;
  const nowDate = options?.now ? options.now() : new Date();
  const nowIso = nowDate.toISOString();
  const idempotencyKey = computeEnquiryIdempotencyKey(input, nowDate.getTime());
  const makeLeadId = options?.generateLeadId || generateServerLeadId;

  try {
    const txOutcome = await repo.runTransaction(async (tx) => {
      const existingIdem = await tx.getIdempotency(idempotencyKey);
      if (existingIdem.exists) {
        const existingLeadId = existingIdem.data()?.leadId;
        if (existingLeadId) {
          const existingEnquiry = await tx.getEnquiry(existingLeadId);
          if (existingEnquiry.exists && existingEnquiry.data()) {
            return { duplicate: true, record: existingEnquiry.data()! };
          }
        }
      }

      let leadId = makeLeadId(nowDate);
      const existingCandidate = await tx.getEnquiry(leadId);
      if (existingCandidate.exists) {
        // Collision guard — retry with a fresh server random ID inside the same transaction
        leadId = generateServerLeadId(nowDate);
      }

      const record: EnquiryRecord = {
        leadId,
        idempotencyKey,
        sourceForm: input.sourceForm,
        pagePath: input.pagePath,
        ...(input.placeName ? { placeName: input.placeName } : {}),
        ...(input.customerName ? { customerName: input.customerName } : {}),
        ...(input.customerPhone ? { customerPhone: input.customerPhone } : {}),
        pickup: input.pickup,
        destination: input.destination,
        stops: input.stops,
        tripType: input.tripType,
        duration: input.duration,
        vehicle: input.vehicle,
        travelDate: input.travelDate,
        returnDate: input.returnDate,
        pickupTime: input.pickupTime,
        passengers: input.passengers,
        luggage: input.luggage,
        notes: input.notes,
        ...(input.attribution ? { attribution: input.attribution } : {}),
        status: "received",
        statusHistory: [{ status: "received", at: nowIso }],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      tx.setEnquiry(leadId, record);
      tx.setIdempotency(idempotencyKey, {
        idempotencyKey,
        leadId,
        createdAt: nowIso,
        expireAt: new Date(nowDate.getTime() + IDEMPOTENCY_TTL_MS),
      });

      return { duplicate: false, record };
    });

    const { record, duplicate } = txOutcome;
    const disclaimer = buildConfirmedDisclaimer(record.leadId);

    return {
      statusCode: duplicate ? 200 : 201,
      body: {
        ok: true,
        status: "persisted",
        persisted: true,
        deliveryConfirmed: true,
        deliveryStatus: "persisted",
        duplicate,
        leadId: record.leadId,
        enquiryId: record.leadId,
        enquiryStatus: record.status,
        createdAt: record.createdAt,
        disclaimer,
        disclosure: disclaimer,
        whatsappUrl: buildWhatsappUrlForEnquiry(record),
        callHref: CALL_PHONE_TEL,
      },
    };
  } catch (err) {
    console.error("Enquiry persistence error:", err);
    return {
      statusCode: 503,
      body: {
        ok: false,
        status: "failed",
        persisted: false,
        deliveryConfirmed: false,
        deliveryStatus: "not_persisted",
        error: `Could not save your enquiry right now. Your details are still in the form — please retry, WhatsApp, or call ${CALL_PHONE_DISPLAY}.`,
      },
    };
  }
}

export async function listEnquiriesForAdmin(
  repo: EnquiryRepository,
  options?: { status?: string; limit?: number },
): Promise<PersistEnquiryResult> {
  try {
    const requestedLimit = Number(options?.limit ?? 100);
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(200, Math.max(1, Math.round(requestedLimit)))
      : 100;
    const allLatest = await repo.listLatest(200);
    const summary = summarizeEnquiries(allLatest);
    const statusFilter = typeof options?.status === "string" ? options.status.trim().toLowerCase() : "";
    const filtered = statusFilter && statusFilter !== "all" && isEnquiryStatus(statusFilter)
      ? allLatest.filter((e) => e.status === statusFilter)
      : allLatest;

    return {
      statusCode: 200,
      body: {
        ok: true,
        summary,
        enquiries: filtered.slice(0, limit),
      },
    };
  } catch (err) {
    console.error("Admin list enquiries error:", err);
    return {
      statusCode: 503,
      body: {
        ok: false,
        error: "Unable to load enquiries from the database right now.",
      },
    };
  }
}

export async function updateEnquiryStatusByAdmin(
  repo: EnquiryRepository,
  leadId: string,
  rawStatus: unknown,
  rawNote?: unknown,
  now = new Date(),
): Promise<PersistEnquiryResult> {
  const cleanLeadId = typeof leadId === "string" ? leadId.trim() : "";
  if (!/^GTK-[A-Z0-9-]{4,32}$/.test(cleanLeadId)) {
    return { statusCode: 400, body: { ok: false, error: "Invalid lead ID format." } };
  }
  if (!isEnquiryStatus(rawStatus)) {
    return {
      statusCode: 400,
      body: {
        ok: false,
        error: "Invalid status. Allowed values: received, pending, contacted, converted, failed.",
      },
    };
  }
  const nextStatus: EnquiryStatus = rawStatus;
  const note = sanitizeText(rawNote || "", 300);
  const nowIso = now.toISOString();

  try {
    const result = await repo.runTransaction(async (tx) => {
      const snap = await tx.getEnquiry(cleanLeadId);
      if (!snap.exists || !snap.data()) return null;

      const current = snap.data()!;
      const history = Array.isArray(current.statusHistory) ? [...current.statusHistory] : [];
      history.push({ status: nextStatus, at: nowIso, ...(note ? { note } : {}) });

      const updated: EnquiryRecord = {
        ...current,
        status: nextStatus,
        ...(note ? { statusNote: note } : {}),
        statusHistory: history.slice(-30),
        updatedAt: nowIso,
      };
      tx.setEnquiry(cleanLeadId, updated);
      return updated;
    });

    if (!result) {
      return { statusCode: 404, body: { ok: false, error: "Enquiry not found." } };
    }

    return {
      statusCode: 200,
      body: { ok: true, enquiry: result },
    };
  } catch (err) {
    console.error("Admin update enquiry status error:", err);
    return {
      statusCode: 503,
      body: { ok: false, error: "Unable to update enquiry status right now." },
    };
  }
}
