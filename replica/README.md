# Replica Skill adaptation — Get Taxi Kovai

This project adapts the 11-stage methodology in [Jakeschincariol/replica-skill](https://github.com/Jakeschincariol/replica-skill) to improve Get Taxi Kovai's own website and booking journey. It is a methodology reference; the original Claude skills are not installed or running here.

We are improving an owned taxi-service website, not cloning a competitor. No competitor source code, brand identity, logos, photos, or proprietary content are to be copied.

## 11-stage completion ledger

| Stage | Replica Skill phase | Current status | Exit condition |
|---|---|---|---|
| 1 | Recon | Code audit complete; real-device checks pending | Complete page/flow inventory and confirm important journeys on real devices. |
| 2 | Architect | Documented; live production configuration checks pending | Verify frontend, static-page generation, enquiry API, data, and deployment boundaries. |
| 3 | Design | Palette/contrast audited; visual and responsive review pending | Verify mobile/desktop states, accessibility, and brand-safe imagery. |
| 4 | Build | Core fare, booking-copy, route and trust fixes implemented; automated regression validation passed | Resolve remaining source issues and keep all tariff displays consistent. |
| 5 | Backend | Code audit and service tests reviewed; live configuration pending | Verify enquiry persistence, admin workflow, failure states, and privacy boundaries. |
| 6 | Test | Automated branch validation passed on code commit 2f9f1fd (run 51822802276); manual tests pending | All automated checks pass on current branch and manual mobile/desktop tests are recorded. |
| 7 | Diff / parity | Adapted and documented | No competitor app was supplied; measure coverage against Get Taxi's own requirements. |
| 8 | Entrepreneur | Initial evidence review completed; review sample remains small | Use real, linked customer feedback only; do not extrapolate from a small sample. |
| 9 | Brand | Competitor text sweep completed; outdated fleet-card graphics removed from display; destination image licensing pending | Keep Get Taxi Kovai distinct and verify all remaining image rights and crops. |
| 10 | Launch | In progress | Validate generated landing pages, pricing, metadata, consent, conversion tracking, and contact paths. |
| 11 | Deploy | Not started | Preflight passes, user separately approves merge, then verify the automatic production deployment. |

## Working artifacts

- `recon.md` — page and journey inventory.
- `architecture.md` and `backend.md` — application and enquiry persistence map.
- `design-tokens.json` and `design-audit.md` — palette and contrast.
- `features.csv`, `diff.md`, and `bug-report.md` — requirement coverage and tracked findings.
- `test-plan.md` — automated and manual verification.
- `entrepreneur.md` — linked Google review evidence.
- `brand.md`, `launch.md`, and `deploy-preflight.md` — brand and release gates.

## Confirmed project constraints

- Keep all work on `replica-skill-improvements`; do not modify `main` during implementation.
- Current confirmed tariffs are documented in `src/data/tariffs.ts` and the project notes. Do not invent rates for vehicle categories that are quote-only.
- Hourly Sedan pricing is confirmed only for 1–2 hours: ₹375/hour, 10 km included per hour, and ₹20/km for additional distance. Rentals longer than 2 hours require a confirmed quote until further rates are approved.
- Booking requests saved in browser storage are not dispatch-confirmed bookings.
- Do not publish invented testimonials, ratings, customer counts, vehicle counts, or driver-verification claims.
- The production Pages workflow runs on pushes to `main`; merging is therefore a live-deployment action.

## Remaining release gates

1. Complete real browser/device testing for fare calculation, route selection, WhatsApp handoff, booking history, consent, keyboard and screen-reader operation.
2. Verify the live Firestore/API configuration and end-to-end enquiry delivery in a safe staging environment.
3. Complete destination/blog image licensing and mobile-crop review.
4. Review remaining legal, tour-package and payment statements against the business's actual operating policy.
5. Complete the launch preflight and receive separate user approval before any merge or deployment.
