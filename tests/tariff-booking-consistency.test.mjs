import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => fs.readFileSync(path, "utf8");
const homeGenerator = read("generate-all-pages.js");
const discoveryGenerator = read("generate-discovery-pages.js");
const legalGenerator = read("create-legal-pages.js");
const staticBuilder = read("build-static-site.js");
const tariffs = read("src/data/tariffs.ts");
const tours = read("src/data/tours.ts");
const hero = read("src/components/HeroFareCalculator.tsx");
const booking = read("src/components/BookingModal.tsx");
const history = read("src/components/TrackBookingModal.tsx");
const app = read("src/App.tsx");
const matrix = read("src/components/DistanceMatrix.tsx");
const fleet = read("src/components/FleetShowcase.tsx");
const tariffTable = read("src/components/TariffTable.tsx");
const blogs = read("src/data/blogs.ts");
const locationsInput = read("src/components/LocationAutocompleteInput.tsx");

const generators = [homeGenerator, discoveryGenerator, legalGenerator, staticBuilder].join("\n");
assert.doesNotMatch(generators, /₹16\/km|₹25\/km \+ ₹500|₹350\/hour|₹300\/hour|₹1,450|₹2,850|₹4,250/, "Generated source must not advertise outdated or unapproved tariffs");
assert.doesNotMatch(generators, /Fast 10-Min Doorstep Pickup|10-to-15 minute doorstep cab pickup|prompt 15-minute doorstep pickups|Free Cancellation Anytime|Live Cab Dispatch|24\/7 Pickup|24\/7 flight tracking|instant doorstep pickup|15-Minute Doorstep Dispatch|verified mountain drivers|Expert Drivers|Hill Climbs:.*Included/, "Generated source must not promise unverified pickup SLAs or unlimited cancellation");
assert.match(tariffs, /1–2 hours: ₹375 per hour, with 10 km included per hour/i, "Tariff policy should show the approved 1–2 hour package");
assert.match(tariffs, /Rentals longer than 2 hours: call for a confirmed quote/i, "Longer hourly packages should be quote-only until approved");
assert.match(tariffs, /hill charge \(Sedan ₹400 \/ SUV ₹500\)/, "Multi-day hill surcharge should use the approved Sedan/SUV values");
assert.match(tours, /Hill charge: Sedan ₹400 \/ SUV ₹500\./, "Tour pages should use the approved hill surcharge");
assert.match(staticBuilder, /hill charge \(Sedan ₹400 \/ SUV ₹500\)/, "Shared static footer should use the approved hill surcharge");
assert.doesNotMatch(tariffs, /24\/7 flight tracking|instant doorstep pickup/i, "Tariff FAQ must not promise unsupported flight tracking or instant pickup");

assert.match(hero, /const calculateLocalPackageFare = \(hours: number\): number => \{\s*return hours >= 1 && hours <= 2 \? hours \* 375 : 0;/, "Calculator must not calculate unapproved 3+ hour package prices");
assert.match(hero, /const extraKm = Math\.max\(0, actualKm - includedKm\);/, "Hourly calculator should charge only distance above the included allowance");
assert.match(hero, /₹20\/km/, "Hourly calculator should disclose the approved extra-distance rate");
assert.match(hero, /isAirportPickup/, "Fixed-route matching must distinguish airport pickups from city pickups");
assert.match(hero, /setPickupIsSelected\(true\)/, "Preset pickup hubs should trigger verified route-distance lookup");
assert.match(hero, /setDropIsSelected\(true\)/, "Preset drop hubs should trigger verified route-distance lookup");
assert.doesNotMatch(hero, /Estimated All-Inclusive Fare/, "Fare summary must not imply tolls and permits are included");

assert.doesNotMatch(booking, /Fast 10-Min Doorstep Pickup|Free Cancellation Anytime|Prompt 10-min doorstep pickup/, "Booking message must not promise unsupported pickup or cancellation terms");
assert.match(booking, /Save Booking Request/, "Local-only form must not claim that the taxi booking is confirmed");
assert.doesNotMatch(booking, /Confirm Cab Booking Now/, "Local-only form must not use a confirmation CTA before dispatch accepts the request");
assert.match(tariffTable, /Additional Charges/, "Round-trip table must not label tolls/permits as driver bata");
assert.match(booking, /not reached dispatch yet/, "Booking modal must disclose that local requests have not reached dispatch");
assert.match(history, /Request Saved on This Device/, "Booking history must not imply live dispatch status");
assert.match(history, /type="button"/, "Saved booking history items should be keyboard-operable buttons");
assert.match(locationsInput, /aria-label=\{label\}/, "Location autocomplete controls should expose accessible labels");
assert.match(booking, /aria-label="Your full name"/, "Booking form should expose accessible names for its inputs");
assert.doesNotMatch(app, /distanceFromCbeKm : 100/, "Quick booking must not invent a 100 km fallback");
assert.match(app, /hasVerifiedDistance/, "Quick booking must require a known distance before calculating an estimate");
assert.match(matrix, /const isAirportOrigin/, "Distance Matrix must distinguish airport and city-centre origins");
assert.doesNotMatch(fleet, /vehicle\.image|vehicle\.fallbackImage|GPS-enabled|verified professional local drivers/, "Fleet cards must not render outdated vehicle artwork or unsupported driver claims");
assert.match(legalGenerator, /Last Updated: December 25, 2026/, "Legal pages should show the current review date");
assert.doesNotMatch(blogs, /₹350\/hour|₹300\/hour|₹16\/km|₹25\/km|hill charge \(Sedan ₹300 \/ SUV ₹500\)|50,000\+|4\.9-star|5-15 Minutes|verified local drivers|GPS tracking|background checks|automated flight monitoring|up to 50%/, "Blog content must not contain stale tariffs or unsupported trust and pickup claims");

console.log("PASS: tariff consistency, booking truthfulness, and route-origin safeguards");
