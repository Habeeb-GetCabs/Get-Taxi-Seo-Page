# Replica Skill adaptation — Get Taxi Kovai

This project adapts the 11-stage methodology in [Jakeschincariol/replica-skill](https://github.com/Jakeschincariol/replica-skill) to improve Get Taxi Kovai's own website and booking journey. It is a methodology reference; the original Claude skills are not installed or running here.

We are improving an owned taxi-service website, not cloning a competitor. No competitor source code, brand identity, logos, photos, or proprietary content are to be copied.

## 11-stage completion ledger

| Stage | Replica Skill phase | Current status | Exit condition |
|---|---|---|---|
| 1 | Recon | Code audit complete; visual/device checks pending | Complete page/flow inventory and confirm important journeys on real devices. |
| 2 | Architect | Documented; production configuration checks pending | Verify the actual frontend, static-page, enquiry API, data, and deployment boundaries. |
| 3 | Design | Palette and contrast audited; visual review pending | Verify responsive states, accessibility, and brand-safe imagery. |
| 4 | Build | In progress | Finish fare, booking, trust, SEO, and responsive fixes on this branch. |
| 5 | Backend | Code audit and service tests reviewed; live configuration pending | Verify enquiry persistence, admin workflow, failure states, and privacy boundaries; do not imply local requests reached dispatch. |
| 6 | Test | Automated checks passed on commit 38e; later copy/test changes awaiting latest CI; manual tests pending | Automated checks pass and manual mobile/desktop booking tests are recorded. |
| 7 | Diff / parity | Adapted and documented | No reference competitor app was supplied; measure coverage against Get Taxi's own agreed requirements instead. |
| 8 | Entrepreneur | Initial evidence review completed; sample remains small | Use real, linked customer feedback only; sample is currently too small for broad conclusions. |
| 9 | Brand | Text and palette rules documented; image licensing pending | Keep Get Taxi Kovai identity distinct and use only owned/licensed/brand-safe assets. |
| 10 | Launch | In progress | Validate landing pages, pricing copy, metadata, consent, conversion tracking, and contact paths. |
| 11 | Deploy | Not started | Preflight passes, user approves merge, then verify the automatic production deployment. |

## Working artifacts\n\n- `recon.md` — page and journey inventory.\n- `architecture.md` and `backend.md` — application and enquiry persistence map.\n- `design-tokens.json` and `design-audit.md` — palette and contrast.\n- `features.csv`, `diff.md`, and `bug-report.md` — requirement coverage and tracked findings.\n- `test-plan.md` — automated and manual verification.\n- `entrepreneur.md` — linked Google review evidence.\n- `brand.md`, `launch.md`, and `deploy-preflight.md` — brand and release gates.\n\n## Confirmed project constraints

- Keep all work on `replica-skill-improvements`; do not modify `main` during implementation.
- Current confirmed tariffs are documented in `src/data/tariffs.ts` and the project notes. Do not invent rates for vehicle categories that are quote-only.
- Booking requests saved in browser storage are not dispatch-confirmed bookings.
- Do not publish invented testimonials, ratings, customer counts, vehicle counts, or driver-verification claims.
- The production Pages workflow runs on pushes to `main`; merging is therefore a live-deployment action.

## Known open decisions

1. Confirm the hourly-rental tiers and extra-kilometre rule. The calculator and the published rate card currently differ for longer rentals.
2. Confirm which existing customer testimonials, customer counts, pickup-time promises, and driver-verification claims have evidence before restoring any of them.
3. Perform real browser/device tests; CI alone cannot prove the WhatsApp handoff or Google Places interactions work on a phone.
