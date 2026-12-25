# Stage 1 — Recon

## Scope

Audit the owned Get Taxi Kovai website and customer journeys. No competitor app or reference URL was supplied for a clean-room clone comparison, so this is an internal product/website reconstruction rather than competitor replication.

## Main surfaces found

- Main React/Vite experience: hero fare calculator, local and outstation trip selection, vehicle selection, tours, tariff table, fleet, distance matrix, blogs, reviews, FAQ, header/footer.
- Generated static pages: homepage, one-way taxi, hourly rental, tariff, tours, destination/discovery pages, blog articles, about/contact, and legal pages.
- Direct conversion paths: telephone links, WhatsApp links, enquiry forms, and booking modal.
- Booking history: browser-local storage under `covai_taxi_bookings`; not a server-side dispatch ledger.
- Enquiry persistence: separate server-side enquiry service and admin workflow; this must be tested independently from the local booking modal.
- Analytics: consent manager and centralized conversion tracking; Google tags are gated by the consent state.
- Deployment: multi-page Vite build and GitHub Pages workflow.

## Key customer journeys

1. Local ride: choose pickup/drop, choose Sedan or SUV, see calculated fare, complete request form, save locally, then send the request to dispatch by WhatsApp.
2. One-way outstation: choose route/vehicle, apply the 130 km minimum and ₹500 driver bata for published Sedan/SUV rates, disclose tolls/permits, then submit.
3. Round trip: choose destination/duration, apply 250 km/day minimum and the published Sedan/SUV rate, then submit.
4. Fixed route: select a Coimbatore-origin fixed route; preserve the published route fare and avoid applying the per-km formula twice.
5. Tour package: select a published tour and vehicle; confirm package inclusions and any quote-only vehicle category.
6. Track request: search the requests saved on the current device; explicitly state that live dispatch status is not connected.
7. Contact: call or open WhatsApp from desktop/mobile CTAs.

## Recon findings

- The main booking modal correctly distinguishes a locally saved request from a dispatch-confirmed booking.
- The review form previously marked user-entered content as verified and showed local-only submissions as published. It has been replaced on this branch with links to the live Google Business Profile.
- Existing sample testimonials and unsupported 4.9/5, 1,840-review, and 6,000+ customer claims were present. These are being removed in favour of direct Google review links and dated, verified profile data.
- Tariff copy had multiple stale rates in the footer, structured data, and generated fleet cards.
- The hourly rate card and calculator now publish only the confirmed Sedan 1–2 hour package; 3+ hour rentals are quote-only until the owner approves more tiers.
