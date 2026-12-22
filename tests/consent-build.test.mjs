import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const dist = path.join(process.cwd(), 'dist');
assert.equal(fs.existsSync(dist), true, 'Vite dist directory must exist');
const pages = fs.readdirSync(dist).filter((name) => name.endsWith('.html') && name !== 'admin-security.html');
let trackedPages = 0;

for (const name of pages) {
  const html = fs.readFileSync(path.join(dist, name), 'utf8');
  if (!html.includes('/js/conversion-tracking.js')) continue;
  trackedPages++;
  assert.equal(html.includes('/js/consent-manager.js'), true, name + ' must load the consent manager');
  assert.equal(html.includes('googletagmanager.com/gtag/js'), false, name + ' must not load Google tags before consent');
  assert.equal(html.includes("gtag('consent', 'default', defaults);"), true, name + ' must set Consent Mode defaults');
  assert.equal(html.includes("analytics_storage:'denied'"), true, name + ' must default analytics to denied');
  assert.equal(html.includes("send_page_view: false"), true, name + ' must disable automatic page views before consent');
}

assert.ok(trackedPages > 0, 'At least one HTML page must use centralized conversion tracking');
assert.equal(fs.existsSync(path.join(dist, 'js', 'consent-manager.js')), true, 'Consent manager asset must be published');
console.log('PASS: consent build checks for ' + trackedPages + ' tracked HTML pages.');
