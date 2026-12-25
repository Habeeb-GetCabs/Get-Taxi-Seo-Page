# Stage 5 — Backend audit

## Enquiry persistence path

The repository contains a separate Express API in `server.ts` backed by Cloud Firestore.

- Public `POST /api/enquiries` validates and normalizes the submitted enquiry.
- Firestore writes are transactional and use an idempotency collection; the idempotency record TTL is seven days.
- Successful responses distinguish a persisted enquiry from a confirmed taxi booking. The disclaimer explicitly says the enquiry is not itself a confirmed booking.
- Database failures return a 503 with `persisted: false`; the service does not fall back to fake in-memory persistence.
- Public writes have an in-process IP rate limit of 20 attempts per 10 minutes.
- Attribution accepts click IDs and selected UTM fields while filtering values that look like PII.
- Admin enquiry listing/status changes are protected by the existing Basic Auth middleware and same-origin protections for admin mutations.
- Admin responses set `Cache-Control: no-store`.

## Booking-flow boundary

The generated `contact.html` form posts to `/api/enquiries` and then offers the returned WhatsApp handoff URL. It reports persistence only after the server confirms the Firestore transaction and still distinguishes an enquiry from a confirmed taxi booking.\n\nThe main `BookingModal.tsx` path still saves a request in browser localStorage and then offers a separate WhatsApp handoff. It is not the same as the server-side Firestore enquiry API. The interface must not tell the customer that the local request reached dispatch or that a driver has been assigned.

## Automated test coverage

`tests/enquiries-persistence.test.ts` uses a transactional in-memory repository to test:
- successful writes and generated lead IDs;
- database failure and retry;
- idempotent duplicate handling;
- validation of required fields, dates and phone numbers;
- admin listing, filtering and status lifecycle.

These tests validate service logic, not a live production Firestore write. No test enquiry was written to the live database during this audit.

## Remaining backend verification

- Trace every public form to confirm which ones call `POST /api/enquiries` and which only save locally or open WhatsApp.
- Verify production Firestore credentials and Cloud Run environment configuration without exposing secrets.
- Verify the deployed admin endpoint is protected and the Pages artifact still excludes the admin dashboard.
- Add an end-to-end test against a staging API before attempting a production write.
