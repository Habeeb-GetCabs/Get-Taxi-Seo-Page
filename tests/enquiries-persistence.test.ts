import assert from "node:assert/strict";
import {
  listEnquiriesForAdmin,
  persistEnquiry,
  updateEnquiryStatusByAdmin,
  type EnquiryRepository,
  type EnquiryTransaction,
  type IdempotencyRecord,
} from "../src/server/enquiriesService.ts";
import type { EnquiryRecord } from "../src/data/enquiries.ts";

function createTransactionalMemoryRepo() {
  const enquiries = new Map<string, EnquiryRecord>();
  const idempotency = new Map<string, IdempotencyRecord>();
  let failNextTransaction = false;

  const repo: EnquiryRepository = {
    async runTransaction<T>(fn: (tx: EnquiryTransaction) => Promise<T>): Promise<T> {
      if (failNextTransaction) {
        failNextTransaction = false;
        throw new Error("Simulated Firestore unavailable");
      }
      const pendingEnquiries = new Map<string, EnquiryRecord>();
      const pendingIdempotency = new Map<string, IdempotencyRecord>();
      const tx: EnquiryTransaction = {
        async getEnquiry(leadId: string) {
          const data = pendingEnquiries.get(leadId) ?? enquiries.get(leadId);
          return { exists: Boolean(data), data: () => (data ? structuredClone(data) : undefined) };
        },
        async getIdempotency(key: string) {
          const data = pendingIdempotency.get(key) ?? idempotency.get(key);
          return { exists: Boolean(data), data: () => (data ? structuredClone(data) : undefined) };
        },
        setEnquiry(leadId: string, record: EnquiryRecord) {
          pendingEnquiries.set(leadId, structuredClone(record));
        },
        setIdempotency(key: string, record: IdempotencyRecord) {
          pendingIdempotency.set(key, structuredClone(record));
        },
      };
      const result = await fn(tx);
      // Commit atomically only if fn resolved without throwing
      for (const [k, v] of pendingEnquiries) enquiries.set(k, v);
      for (const [k, v] of pendingIdempotency) idempotency.set(k, v);
      return result;
    },
    async listLatest(limit: number) {
      return Array.from(enquiries.values())
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit)
        .map((e) => structuredClone(e));
    },
  };

  return {
    repo,
    enquiries,
    idempotency,
    failNext() {
      failNextTransaction = true;
    },
  };
}

let passed = 0;
async function test(name: string, fn: () => Promise<void>) {
  await fn();
  passed++;
  console.log(`PASS: ${name}`);
}

await test("1. Successful persistence creates unique server leadId, stores details & attribution, status=received", async () => {
  const store = createTransactionalMemoryRepo();
  const res = await persistEnquiry(store.repo, {
    sourceForm: "contact-booking-form",
    pagePath: "/contact.html?ref=test",
    customerName: "Ramesh Kumar",
    customerPhone: "9876543210",
    pickup: "Gandhipuram",
    destination: "Ooty",
    tripType: "One-Way Drop",
    vehicle: "Executive Sedan",
    idempotencyKey: "idem_test_success_0001",
    attribution: {
      gclid: "EAIaIQobChMI123",
      gbraid: "GBRAID_1",
      wbraid: "WBRAID_1",
      utm_source: "google",
      utm_medium: "9876543210", // poisoned phone -> must be stripped
      utm_campaign: "kovai@example.com", // poisoned email -> must be stripped
      landing_page: "/oneway.html?secret=1",
      original_enquiry_timestamp: "2026-12-21T10:00:00.000Z",
    },
  });

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.persisted, true);
  assert.equal(res.body.deliveryConfirmed, true);
  assert.equal(res.body.deliveryStatus, "persisted");
  assert.match(String(res.body.disclaimer), /not a confirmed taxi booking/i);
  assert.equal(res.body.duplicate, false);
  assert.match(String(res.body.leadId), /^GTK-\d{8}-[A-F0-9]{8}$/);
  assert.equal(store.enquiries.size, 1);

  const saved = store.enquiries.get(String(res.body.leadId))!;
  assert.equal(saved.status, "received");
  assert.equal(saved.customerName, "Ramesh Kumar");
  assert.equal(saved.customerPhone, "9876543210");
  assert.equal(saved.pagePath, "/contact.html");
  assert.equal(saved.statusHistory.length, 1);
  assert.equal(saved.statusHistory[0].status, "received");
  assert.deepEqual(saved.attribution, {
    gclid: "EAIaIQobChMI123",
    gbraid: "GBRAID_1",
    wbraid: "WBRAID_1",
    utm_source: "google",
    landing_page: "/oneway.html",
    original_enquiry_timestamp: "2026-12-21T10:00:00.000Z",
  });
});

await test("2. Database failure returns 503 with persisted=false and writes zero records", async () => {
  const store = createTransactionalMemoryRepo();
  store.failNext();

  const res = await persistEnquiry(store.repo, {
    sourceForm: "mmt-planner-form",
    pickup: "Coimbatore Airport",
    destination: "Kodaikanal",
    idempotencyKey: "idem_test_dbfail_0001",
  });

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.ok, false);
  assert.equal(res.body.persisted, false);
  assert.equal(res.body.deliveryConfirmed, false);
  assert.equal(res.body.deliveryStatus, "not_persisted");
  assert.equal(store.enquiries.size, 0);
  assert.equal(store.idempotency.size, 0);
});

await test("3. Duplicate submission with same idempotencyKey returns existing leadId without creating duplicate", async () => {
  const store = createTransactionalMemoryRepo();
  const payload = {
    sourceForm: "contact-booking-form",
    customerName: "Priya",
    customerPhone: "9876500001",
    pickup: "RS Puram",
    destination: "Isha Yoga",
    idempotencyKey: "idem_test_dupkey_0001",
  };

  const first = await persistEnquiry(store.repo, payload);
  const second = await persistEnquiry(store.repo, payload);

  assert.equal(first.statusCode, 201);
  assert.equal(first.body.duplicate, false);
  assert.equal(second.statusCode, 200);
  assert.equal(second.body.duplicate, true);
  assert.equal(second.body.persisted, true);
  assert.equal(second.body.deliveryConfirmed, true);
  assert.equal(second.body.leadId, first.body.leadId);
  assert.equal(store.enquiries.size, 1);
  assert.equal(store.idempotency.size, 1);
});

await test("4. Duplicate content submission without client idempotencyKey deduplicates in 30-minute bucket", async () => {
  const store = createTransactionalMemoryRepo();
  const fixedNow = () => new Date("2026-12-21T10:15:00.000Z");
  const payload = {
    sourceForm: "place-enquiry-form",
    pickup: "Gandhipuram",
    destination: "Maruthamalai Temple",
    tripType: "Round-Trip",
    vehicle: "Sedan",
  };

  const first = await persistEnquiry(store.repo, payload, { now: fixedNow });
  const second = await persistEnquiry(store.repo, payload, { now: fixedNow });

  assert.equal(first.statusCode, 201);
  assert.equal(second.statusCode, 200);
  assert.equal(second.body.duplicate, true);
  assert.equal(second.body.leadId, first.body.leadId);
  assert.equal(store.enquiries.size, 1);
});

await test("5. Retry with same idempotencyKey after DB failure succeeds cleanly", async () => {
  const store = createTransactionalMemoryRepo();
  const payload = {
    sourceForm: "contact-booking-form",
    customerName: "Karthik",
    customerPhone: "9876500002",
    pickup: "Peelamedu",
    destination: "Valparai",
    idempotencyKey: "idem_test_retry_00001",
  };

  store.failNext();
  const failed = await persistEnquiry(store.repo, payload);
  assert.equal(failed.statusCode, 503);
  assert.equal(store.enquiries.size, 0);

  const retried = await persistEnquiry(store.repo, payload);
  assert.equal(retried.statusCode, 201);
  assert.equal(retried.body.persisted, true);
  assert.equal(retried.body.duplicate, false);
  assert.equal(store.enquiries.size, 1);
});

await test("6. Validation rejects missing required fields, bad dates, and invalid phone numbers", async () => {
  const store = createTransactionalMemoryRepo();

  const missing = await persistEnquiry(store.repo, { pickup: "Gandhipuram" });
  assert.equal(missing.statusCode, 400);
  assert.equal(missing.body.persisted, false);

  const contactMissingName = await persistEnquiry(store.repo, {
    sourceForm: "contact-booking-form",
    pickup: "Gandhipuram",
    destination: "Ooty",
    customerPhone: "9876543210",
  });
  assert.equal(contactMissingName.statusCode, 400);

  const badDates = await persistEnquiry(store.repo, {
    pickup: "Gandhipuram",
    destination: "Ooty",
    travelDate: "2026-12-28",
    returnDate: "2026-12-25",
  });
  assert.equal(badDates.statusCode, 400);

  const badPhone = await persistEnquiry(store.repo, {
    pickup: "Gandhipuram",
    destination: "Ooty",
    customerPhone: "123",
  });
  assert.equal(badPhone.statusCode, 400);
  assert.equal(store.enquiries.size, 0);
});

await test("7. Admin listing, filtering, summary counts, and status lifecycle transitions work cleanly", async () => {
  const store = createTransactionalMemoryRepo();
  const r1 = await persistEnquiry(store.repo, {
    sourceForm: "place-enquiry-form",
    pickup: "Airport",
    destination: "Isha",
    idempotencyKey: "idem_admin_test_00001",
  }, { now: () => new Date("2026-12-21T09:00:00.000Z") });
  const r2 = await persistEnquiry(store.repo, {
    sourceForm: "mmt-planner-form",
    pickup: "Gandhipuram",
    destination: "Munnar",
    idempotencyKey: "idem_admin_test_00002",
  }, { now: () => new Date("2026-12-21T10:00:00.000Z") });

  const id1 = String(r1.body.leadId);
  const id2 = String(r2.body.leadId);

  const u1 = await updateEnquiryStatusByAdmin(store.repo, id1, "contacted", "Called customer");
  assert.equal(u1.statusCode, 200);
  const u2 = await updateEnquiryStatusByAdmin(store.repo, id1, "converted", "Driver assigned");
  assert.equal(u2.statusCode, 200);
  const u3 = await updateEnquiryStatusByAdmin(store.repo, id2, "pending");
  assert.equal(u3.statusCode, 200);

  const badStatus = await updateEnquiryStatusByAdmin(store.repo, id1, "bogus");
  assert.equal(badStatus.statusCode, 400);
  const badId = await updateEnquiryStatusByAdmin(store.repo, "BAD", "failed");
  assert.equal(badId.statusCode, 400);
  const missingId = await updateEnquiryStatusByAdmin(store.repo, "GTK-20261221-FFFFFFFF", "failed");
  assert.equal(missingId.statusCode, 404);

  const allList = await listEnquiriesForAdmin(store.repo);
  assert.equal(allList.statusCode, 200);
  assert.deepEqual(allList.body.summary, {
    total: 2,
    received: 0,
    pending: 1,
    contacted: 0,
    converted: 1,
    failed: 0,
  });

  const convertedOnly = await listEnquiriesForAdmin(store.repo, { status: "converted" });
  const convertedItems = convertedOnly.body.enquiries as EnquiryRecord[];
  assert.equal(convertedItems.length, 1);
  assert.equal(convertedItems[0].leadId, id1);
  assert.equal(convertedItems[0].statusHistory.length, 3);
  assert.equal(convertedItems[0].statusHistory[2].status, "converted");
});

await test("8. Content-based idempotency keeps materially different passenger or trip details separate", async () => {
  const store = createTransactionalMemoryRepo();
  const common = {
    sourceForm: "mmt-planner-form",
    pickup: "Gandhipuram",
    destination: "Ooty",
    tripType: "Round-Trip",
    vehicle: "Sedan",
    travelDate: "2026-12-28",
  };
  const first = await persistEnquiry(store.repo, { ...common, passengers: 2, notes: "Two passengers" }, {
    now: () => new Date("2026-12-21T10:15:00.000Z"),
  });
  const second = await persistEnquiry(store.repo, { ...common, passengers: 5, notes: "Five passengers" }, {
    now: () => new Date("2026-12-21T10:15:00.000Z"),
  });
  assert.equal(first.statusCode, 201);
  assert.equal(second.statusCode, 201);
  assert.equal(second.body.duplicate, false);
  assert.equal(store.enquiries.size, 2);
});

console.log(`\nALL ${passed} ENQUIRY PERSISTENCE TESTS PASSED.`);
