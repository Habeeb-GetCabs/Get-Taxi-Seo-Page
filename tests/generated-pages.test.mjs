import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => fs.readFileSync(path, "utf8");
const home = read("index.html");
const oneWay = read("oneway.html");
const contact = read("contact.html");
const sitemap = read("sitemap.xml");
const robots = read("robots.txt");

assert.match(home, /4\.6 out of 5 rating from 9 reviews/i, "Homepage should use the verified Google rating snapshot");
assert.match(home, /maps\.google\.com\/maps\?cid=13348914906472782557/i, "Homepage should link to the live Google listing");
assert.match(home, /local Sedan ₹80 base \+ ₹28\/km/i, "Homepage should publish the approved local Sedan rate");
assert.match(home, /SUV ₹100 base \+ ₹45\/km/i, "Homepage should publish the approved local SUV rate");
assert.match(home, /Sedan ₹17\/km/i, "Homepage should publish the approved one-way Sedan rate");
assert.match(home, /SUV ₹20\/km/i, "Homepage should publish the approved one-way SUV rate");
assert.match(home, /₹500 driver bata/i, "Homepage should disclose the one-way driver bata");
assert.doesNotMatch(home, /6,000\+|4\.9 \/ 5\.0|1,840 reviews|Karthik Subramanian|Priya Sundaram/i, "Homepage must not publish unsupported social-proof claims or sample testimonials");
assert.doesNotMatch(home, /aggregateRating/i, "LocalBusiness homepage must not emit self-serving aggregate review markup");
assert.match(home, /Pickup timing confirmed by dispatch/i, "Homepage should state that pickup timing is confirmed by dispatch");
assert.doesNotMatch(home, /Fast 10-Min Doorstep Pickup|10-minute doorstep pickup|15-minute doorstep dispatch|Free Cancellation Anytime/i, "Homepage must not promise unverified pickup SLAs or unlimited cancellation");

assert.match(oneWay, /₹17/i, "One-way page should include the current Sedan rate");
assert.match(oneWay, /₹20/i, "One-way page should include the current SUV rate");
assert.match(oneWay, /₹500/i, "One-way page should disclose driver bata");
assert.match(oneWay, /130\s*(KM|km)/i, "One-way page should disclose the minimum billable distance");

assert.match(robots, /Sitemap:\s*https:\/\/gettaxikovai\.in\/sitemap\.xml/i, "robots.txt should point to the production sitemap");
assert.match(sitemap, /https:\/\/gettaxikovai\.in\//i, "sitemap should use the production domain");
assert.doesNotMatch(sitemap, /staging|localhost|vercel\.app|pages\.dev/i, "sitemap must not contain staging or preview hosts");

const htmlFiles = fs.readdirSync(".").filter((name) => name.endsWith(".html") && name !== "admin-security.html");
for (const file of htmlFiles) {
  const html = read(file);
  const staleContentPattern = /₹16\/km|₹350\/hour|₹300\/hour|4\s*Hrs?[^<]{0,80}₹1,450|8\s*Hrs?[^<]{0,80}₹2,850|12\s*Hrs?[^<]{0,80}₹4,250|50,000\+|4\.9-star|Fast 10-Min Doorstep Pickup|10-to-15 minute doorstep cab pickup|prompt 15-minute doorstep pickups|Free Cancellation Anytime|hill charge \(Sedan ₹300 \/ SUV ₹500\)|Live Cab Dispatch|24\/7 Pickup|24\/7 flight tracking|instant doorstep pickup|Trusted Call Taxi In Coimbatore|Punctual 24\/7 Pickup|15-Minute Doorstep Dispatch|verified mountain drivers|Expert Drivers|Hill Climbs:<\/span> <strong[^>]*>Included/i;
  const staleContentMatch = html.match(staleContentPattern);
  assert.equal(staleContentMatch, null, `${file} contains stale copy: ${staleContentMatch?.[0] ?? 'unknown match'}; context: ${staleContentMatch ? html.slice(Math.max(0, staleContentMatch.index - 250), staleContentMatch.index + 350) : ''}`);
  const canonicalTags = [...html.matchAll(/<link[^>]+rel=["']canonical["'][^>]+>/gi)].map((m) => m[0]);
  assert.match(html, /<title>[^<]{5,}<\/title>/i, `${file} should have a descriptive title`);
  assert.match(html, /<meta[^>]+name=["']description["'][^>]+content=["'][^"']{20,}["']/i, `${file} should have a useful meta description`);
  assert.ok(canonicalTags.length > 0, `${file} should contain a canonical link`);
  for (const tag of canonicalTags) {
    assert.match(tag, /https:\/\/gettaxikovai\.in\//i, `${file} canonical must use the production domain`);
    assert.doesNotMatch(tag, /staging|localhost|vercel\.app|pages\.dev/i, `${file} canonical must not use a preview host`);
  }
}

console.log(`PASS: generated-page pricing, review trust, robots, sitemap, and canonical checks (${htmlFiles.length} HTML pages)`);
