# Stage 6 — Test Plan

## Automated checks

The branch-only workflow is `.github/workflows/branch-validation.yml`. It must remain limited to `replica-skill-improvements` and must not contain deployment steps.

Checks:
- `npm ci`
- `npx tsx generate-all-pages.js`
- `node tests/generated-pages.test.mjs`
- `node tests/fare-distance-guards.test.mjs`
- `node tests/tariff-booking-consistency.test.mjs`
- `node tests/conversion-tracking.test.mjs`
- `npx tsx tests/enquiries-persistence.test.ts`
- Browser JavaScript syntax checks
- `npm run lint`
- `npx vite build`
- `node tests/consent-build.test.mjs`

Run `51822802276` completed successfully on code commit `2f9f1fd24a851d71b92f64a68f4a751f1ed3ca1f`. It passed static generation, generated-page pricing/trust checks, route-distance safeguards, tariff/booking consistency, conversion tracking, enquiry persistence, JS syntax, TypeScript, Vite build, and consent gating. The workflow validates only `replica-skill-improvements` and contains no deployment steps. Any later code changes must be revalidated.

## Manual test matrix — required before DONE

| Flow | Device | Expected result | Status |
|---|---|---|---|
| Local Sedan 10 km | Android mobile | ₹80 + 10×₹28 = ₹360 | Pending |
| Local Sedan 30 km | Android mobile | ₹80 + 30×₹28 + ₹150 = ₹1,070 | Pending |
| Local SUV 30 km | Android mobile | ₹100 + 30×₹45 + ₹150 = ₹1,600 | Pending |
| One-way Sedan below 130 km | Android mobile | 130×₹17 + ₹500 = ₹2,710 before tolls/permits | Pending |
| One-way SUV below 130 km | Android mobile | 130×₹20 + ₹500 = ₹3,100 before tolls/permits | Pending |
| Round trip Sedan 1 day | Android mobile | ₹500 + 250×₹15 = ₹4,250 before tolls/permits | Pending |
| Round trip SUV 1 day | Android mobile | ₹500 + 250×₹20 = ₹5,500 before tolls/permits | Pending |
| Fixed Ooty route | Android mobile | Sedan fixed fare ₹3,500; other vehicles quote-only | Pending |
| Hourly Sedan 1–2 hours | Android mobile | ₹375/hour; 10 km included per hour; extra distance ₹20/km | Pending |
| Hourly Sedan 3+ hours | Android mobile | Call for Quote; no unapproved total shown | Pending |
| WhatsApp handoff | Android + desktop | Correct customer, route, date, vehicle and fare in message | Pending |
| Hero local route distance | Android + desktop | Google driving distance is used after both Places selections; no generic fallback fare | Pending |
| Google Maps unavailable | Android + desktop | Manual KM entry is required; no invented 12/50/130 km default | Pending |
| Airport pickup fallback | Android + desktop | Airport-to-destination route never uses city-centre fallback distance | Pending |
| Unknown route in Distance Matrix | Android + desktop | No fare is displayed when route distance cannot be verified | Pending |
| Local booking history | Android + desktop | Request saved on this device; no false dispatch confirmation | Pending |
| Places autocomplete | Android + desktop | Select pickup/drop suggestions and recalculate distance | Pending |
| Consent reject/accept | Android + desktop | Optional Google tags stay blocked until acceptance | Pending |
| Keyboard and screen reader | Desktop | Controls have labels, focus states, and usable order | Pending |

Manual checks must be performed against a branch preview or local build, not by changing production. Do not mark manual checks complete based only on CI.
