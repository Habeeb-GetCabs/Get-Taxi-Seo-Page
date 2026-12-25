# Replica Skill adaptation — Get Taxi Kovai

This project adapts the 11-stage methodology in [Jakeschincariol/replica-skill](https://github.com/Jakeschincariol/replica-skill) to improve Get Taxi Kovai's own website and booking journey. It is a methodology reference; the original Claude skills are not installed or running here.

We are improving an owned taxi-service website, not cloning a competitor. No competitor source code, brand identity, logos, photos, or proprietary content are to be copied.

## 11-stage completion ledger

| Stage | Replica Skill phase | Current status | Exit condition |
|---|---|---|---|
| 1 | Recon | In progress | Complete page/flow inventory and confirm important journeys on real devices. |
| 2 | Architect | In progress | Document the actual frontend, static-page, enquiry API, data, and deployment boundaries. |
| 3 | Design | In progress | Record the current design tokens and verify contrast, responsive states, and brand-safe imagery. |
| 4 | Build | In progress | Finish fare, booking, trust, SEO, and responsive fixes on this branch. |
| 5 | Backend | In progress | Verify enquiry persistence, admin workflow, failure states, and privacy boundaries; do not imply local requests reached dispatch. |
| 6 | Test | In progress | Automated checks pass and manual mobile/desktop booking tests are recorded. |
| 7 | Diff / parity | Adapted | No reference competitor app was supplied; measure coverage against Get Taxi's own agreed requirements instead. |
| 8 | Entrepreneur | In progress | Use real, linked customer feedback only; sample is currently too small for broad conclusions. |
| 9 | Brand | In progress | Keep Get Taxi Kovai identity distinct and use only owned/licensed/brand-safe assets. |
| 10 | Launch | In progress | Validate landing pages, pricing copy, metadata, consent, conversion tracking, and contact paths. |
| 11 | Deploy | Not started | Preflight passes, user approves merge, then verify the automatic production deployment. |

## Confirmed project constraints

- Keep all work on `replica-skill-improvements`; do not modify `main` during implementation.
- Current confirmed tariffs are documented in `src/data/tariffs.ts` and the project notes. Do not invent rates for vehicle categories that are quote-only.
- Booking requests saved in browser storage are not dispatch-confirmed bookings.
- Do not publish invented testimonials, ratings, customer counts, vehicle counts, or driver-verification claims.
- The production Pages workflow runs on pushes to `main`; merging is therefore a live-deployment action.

## Known open decisions

1. Confirm the hourly-rental tiers and extra-kilometre rule. The calculator and the published rate card currently differ for longer rentals.
2. Confirm which existing customer testimonials, customer counts, pickup-time promises, and driver-verification claims have evidence before restoring any of them.
3. Perform real browser/device tests; CI alone cannot prove the WhatsApp handoff or Google Places interactions work on a phone.
