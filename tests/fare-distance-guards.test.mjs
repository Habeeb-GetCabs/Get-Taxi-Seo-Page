import assert from "node:assert/strict";
import fs from "node:fs";

const hero = fs.readFileSync("src/components/HeroFareCalculator.tsx", "utf8");
const matrix = fs.readFileSync("src/components/DistanceMatrix.tsx", "utf8");

assert.match(hero, /new maps\.DistanceMatrixService\(\)/, "Hero calculator should use Google Maps driving distance when available");
assert.match(hero, /pickupIsSelected && !dropIsSelected|!pickupIsSelected \|\| !dropIsSelected/, "Hero distance lookup should require explicit place selections");
assert.match(hero, /if \(tripType === 'local-ride'\) return 0;/, "Hero local ride must not invent a default distance");
assert.doesNotMatch(hero, /return tripType === 'local-ride' \? 12 : 50;/, "Hero must not fall back to generic 12/50 km estimates");
assert.match(hero, /Enter Custom KM/, "Hero should offer manual distance entry when a route cannot be verified");

assert.match(matrix, /const getFallbackDistance = \(origin: string, destination: string\): number \| null/, "Distance Matrix fallback should represent unknown routes explicitly");
assert.match(matrix, /return null;/, "Distance Matrix should return no distance for unknown routes");
assert.doesNotMatch(matrix, /return 130;/, "Distance Matrix must not invent a 130 km default");
assert.match(matrix, /Google Maps could not calculate this route/, "Unknown route should show a clear fallback message");

console.log("PASS: route-distance safeguards prevent fabricated fare estimates");
