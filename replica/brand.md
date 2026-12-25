# Stage 9 — Brand

## Identity

- Public brand: Get Taxi Kovai.
- Category: Coimbatore taxi, local rides, airport transfers, outstation drops, round trips, hourly rentals, and tour packages.
- Visual direction: warm taxi yellow, deep navy, slate, and white.
- Typography: Outfit for display headings; Plus Jakarta Sans for body copy.

## Brand rules

- Use the exact brand name “Get Taxi Kovai” consistently.
- Use only original, licensed, or otherwise brand-safe images.
- Never use competitor names, logos, photos, or identifiable competitor vehicles.
- Keep pricing direct and explain minimum kilometres, driver bata, tolls, permits, and fixed-route exceptions.
- Do not claim a rating, customer count, fleet count, driver verification rate, or pickup SLA without evidence.
- Do not use competitor brand identity as a shortcut for trust or conversion.

## Sweep results

- GitHub text search of the default branch for Uber, Ola, Rapido, RedTaxi, and Fast Track returned no matches. The reviewed development-branch copy was also swept for these competitor references.
- Visually inspected the five local fleet-card graphics in `public/images/vehicles/`. They were branded Get Taxi Kovai artwork, not competitor imagery, but included obsolete fare copy and an incorrect phone/domain in the hatchback graphic.
- Removed those five graphics from the rendered Fleet Showcase and replaced them with a neutral CSS vehicle illustration. The obsolete files are no longer displayed by that component.
- The destination images in `src/data/tours.ts` use Wikimedia Commons image URLs; blog and fallback images include Unsplash URLs. Their individual attribution/licence terms and final mobile crops still need a full asset-by-asset review.

## Open verification

- Complete licence/attribution review for all destination, blog, and remaining static images.
- Check every rendered image and mobile crop on the actual website before release.
