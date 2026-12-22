import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const TRACKER_PATH = path.join(ROOT, 'public/js/conversion-tracking.js');
const TRACKER_CODE = fs.readFileSync(TRACKER_PATH, 'utf8');

function createStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(String(k), String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    _dump() {
      return Object.fromEntries(map.entries());
    },
  };
}

function createTrackerSandbox({
  url = 'https://gettaxikovai.in/make-my-trip.html?gclid=TESTGCLID1&utm_source=google&utm_medium=cpc&utm_campaign=kovai',
  localStorage = createStorage(),
  sessionStorage = createStorage(),
  consented = true,
  mockFetch = async () => ({ ok: false, status: 503, json: async () => ({ ok: false, error: 'DB unavailable' }) }),
} = {}) {
  const parsed = new URL(url);
  const events = [];
  const dataLayer = [];
  if (consented) {
    localStorage.setItem('gtk_consent', JSON.stringify({
      analytics_storage: 'granted', ad_storage: 'granted', ad_user_data: 'granted',
      ad_personalization: 'granted', consent_version: 2,
    }));
  }
  const listeners = new Map();

  const windowObj = {
    location: {
      origin: parsed.origin,
      pathname: parsed.pathname,
      search: parsed.search,
      href: parsed.href,
    },
    localStorage,
    sessionStorage,
    dataLayer,
    gtag(...args) {
      if (args[0] === 'event') {
        events.push({ name: args[1], params: args[2] });
      }
      dataLayer.push(args);
    },
  };

  const documentObj = {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    querySelectorAll() {
      return [];
    },
  };

  windowObj.document = documentObj;
  windowObj.window = windowObj;

  const context = vm.createContext({
    window: windowObj,
    document: documentObj,
    fetch: mockFetch,
    URL,
    URLSearchParams,
    Date,
    Object,
    Array,
    JSON,
    Number,
    String,
    Boolean,
    RegExp,
    Math,
    console,
    setTimeout,
    clearTimeout,
  });

  vm.runInContext(TRACKER_CODE, context, { filename: 'public/js/conversion-tracking.js' });

  return {
    GTK: windowObj.GTKTracking,
    events,
    dataLayer,
    localStorage,
    sessionStorage,
    dispatchClick(target) {
      const fns = listeners.get('click') || [];
      const evt = {
        target,
        defaultPrevented: false,
        preventDefault() {
          this.defaultPrevented = true;
        },
      };
      for (const fn of fns) fn(evt);
      return evt;
    },
  };
}

function makeFakeClassList(initialHidden = true) {
  const set = new Set(initialHidden ? ['hidden'] : []);
  return {
    add(c) { set.add(c); },
    remove(c) { set.delete(c); },
    contains(c) { return set.has(c); },
  };
}

function makeFakeElement(tag = 'div', props = {}) {
  const listeners = new Map();
  return {
    tagName: tag.toUpperCase(),
    value: props.value ?? '',
    textContent: props.textContent ?? '',
    href: props.href ?? '',
    disabled: false,
    dataset: {},
    classList: makeFakeClassList(props.hidden ?? false),
    style: {},
    innerHTML: '',
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    async trigger(type, evt = {}) {
      const fns = listeners.get(type) || [];
      for (const fn of fns) {
        await fn({ preventDefault() {}, target: this, currentTarget: this, ...evt });
      }
    },
    querySelector(sel) {
      return props.querySelector ? props.querySelector(sel) : null;
    },
    querySelectorAll() {
      return [];
    },
    setAttribute() {},
    getAttribute() { return ''; },
    appendChild() {},
  };
}

function extractInlineScriptMatching(html, needle) {
  const matches = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  const hit = matches.find((m) => m[1].includes(needle));
  assert.ok(hit, `Could not find inline <script> containing "${needle}" in HTML`);
  return hit[1];
}

async function runMmtPlannerScenario({ mockFetch }) {
  const html = fs.readFileSync(path.join(ROOT, 'make-my-trip.html'), 'utf8');
  const scriptCode = extractInlineScriptMatching(html, "getElementById('mmt-planner-form')");

  const submitBtn = makeFakeElement('button');
  const form = makeFakeElement('form', {
    querySelector: (sel) => (sel === 'button[type="submit"]' ? submitBtn : null),
  });

  const els = {
    'mmt-planner-form': form,
    'mmt-pickup': makeFakeElement('input', { value: 'Gandhipuram' }),
    'mmt-destination': makeFakeElement('input', { value: 'Ooty' }),
    'mmt-triptype': makeFakeElement('select', { value: 'Round-Trip Sightseeing' }),
    'mmt-duration': makeFakeElement('select', { value: '2 Days / 1 Night' }),
    'mmt-vehicle': makeFakeElement('select', { value: 'Executive Sedan' }),
    'mmt-passengers': makeFakeElement('input', { value: '4' }),
    'mmt-luggage': makeFakeElement('select', { value: 'Standard (1–2 Medium Bags)' }),
    'mmt-date': makeFakeElement('input', { value: '2026-12-25' }),
    'mmt-return-date': makeFakeElement('input', { value: '2026-12-26' }),
    'mmt-time': makeFakeElement('input', { value: '07:30' }),
    'mmt-phone': makeFakeElement('input', { value: '9876543210' }),
    'mmt-notes': makeFakeElement('textarea', { value: 'Window seat preference' }),
    'mmt-stop-picker': makeFakeElement('select', { value: '' }),
    'mmt-add-stop-btn': makeFakeElement('button'),
    'mmt-custom-stop': makeFakeElement('input', { value: '' }),
    'mmt-add-custom-btn': makeFakeElement('button'),
    'mmt-selected-stops': makeFakeElement('div'),
    'mmt-reset-btn': makeFakeElement('button'),
    'mmt-error-alert': makeFakeElement('div', { hidden: true }),
    'mmt-status-banner': makeFakeElement('div', { hidden: true }),
    'mmt-status-heading': makeFakeElement('span'),
    'mmt-ref-badge': makeFakeElement('span'),
    'mmt-status-disclaimer': makeFakeElement('p'),
    'mmt-status-wa-link': makeFakeElement('a'),
    'mmt-gmaps-link': makeFakeElement('a'),
    'summary-title': makeFakeElement('h2'),
    'summary-meta': makeFakeElement('p'),
    'summary-sequence': makeFakeElement('div'),
  };

  const sandbox = createTrackerSandbox({ mockFetch });
  const docListeners = new Map();

  const windowObj = {
    location: {
      origin: 'https://gettaxikovai.in',
      pathname: '/make-my-trip.html',
      search: '?gclid=TESTGCLID1',
      href: 'https://gettaxikovai.in/make-my-trip.html?gclid=TESTGCLID1',
    },
    GTKTracking: sandbox.GTK,
    URL,
    URLSearchParams,
  };

  const docObj = {
    getElementById: (id) => els[id] || null,
    createElement: (tag) => makeFakeElement(tag),
    querySelectorAll: () => [],
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
  };

  const timers = [];
  const ctx = vm.createContext({
    window: windowObj,
    document: docObj,
    fetch: mockFetch,
    URL,
    URLSearchParams,
    encodeURIComponent,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    console,
    setTimeout: (fn) => { timers.push(fn); return timers.length; },
    clearTimeout: () => {},
  });

  vm.runInContext(scriptCode, ctx, { filename: 'make-my-trip.html#inline' });
  for (const fn of docListeners.get('DOMContentLoaded') || []) fn();

  async function submitOnce() {
    await form.trigger('submit');
    while (timers.length) {
      const fn = timers.shift();
      fn();
    }
  }

  return {
    els,
    submitOnce,
    events: sandbox.events,
    leadEvents: () => sandbox.events.filter((e) => e.name === 'generate_lead'),
  };
}

async function runContactFormScenario({ mockFetch } = {}) {
  const html = fs.readFileSync(path.join(ROOT, 'contact.html'), 'utf8');
  const scriptCode = extractInlineScriptMatching(html, "getElementById('contact-booking-form')");

  const submitBtn = makeFakeElement('button');
  const form = makeFakeElement('form', {
    querySelector: (sel) => (sel === 'button[type="submit"]' ? submitBtn : null),
  });
  const els = {
    'contact-booking-form': form,
    'contact-error-alert': makeFakeElement('div', { hidden: true }),
    'contact-wa-handoff': makeFakeElement('div', { hidden: true }),
    'contact-wa-heading': makeFakeElement('p'),
    'contact-wa-message': makeFakeElement('p'),
    'contact-wa-link': makeFakeElement('a'),
    'cust-name': makeFakeElement('input', { value: 'Ramesh Kumar' }),
    'cust-phone': makeFakeElement('input', { value: '9876543210' }),
    'cust-pickup': makeFakeElement('input', { value: 'Gandhipuram' }),
    'cust-drop': makeFakeElement('input', { value: 'Ooty' }),
    'cust-vehicle': makeFakeElement('select', { value: 'Executive Sedan (Dzire/Etios)' }),
    'cust-triptype': makeFakeElement('select', { value: 'One-Way Drop' }),
  };

  const sandbox = createTrackerSandbox({ url: 'https://gettaxikovai.in/contact.html', mockFetch });
  const docListeners = new Map();
  const ctx = vm.createContext({
    window: { GTKTracking: sandbox.GTK, location: { origin: 'https://gettaxikovai.in', pathname: '/contact.html', search: '' } },
    document: {
      getElementById: (id) => els[id] || null,
      addEventListener(type, fn) {
        if (!docListeners.has(type)) docListeners.set(type, []);
        docListeners.get(type).push(fn);
      },
    },
    fetch: mockFetch || (async () => ({ ok: false, status: 503, json: async () => ({ ok: false, error: 'DB unavailable' }) })),
    encodeURIComponent,
    Date,
    Math,
    String,
    Boolean,
    JSON,
    setTimeout: (fn) => { fn(); return 1; },
  });

  vm.runInContext(scriptCode, ctx, { filename: 'contact.html#inline' });
  for (const fn of docListeners.get('DOMContentLoaded') || []) fn();
  await form.trigger('submit');
  return { els, events: sandbox.events };
}

async function runPlaceFormScenario({ mockFetch } = {}) {
  const html = fs.readFileSync(path.join(ROOT, 'place-isha-yoga-center-adiyogi-coimbatore.html'), 'utf8');
  const scriptCode = extractInlineScriptMatching(html, "querySelector('.place-enquiry-form')");

  const submitBtn = makeFakeElement('button');
  const pickupEl = makeFakeElement('input', { value: 'Coimbatore Airport' });
  const dropEl = makeFakeElement('input', { value: 'Isha Yoga Center' });
  const typeEl = makeFakeElement('select', { value: 'Round-Trip Sightseeing' });
  const paxEl = makeFakeElement('select', { value: '1-4 Pax (Sedan/Hatchback)' });

  const form = makeFakeElement('form', {
    querySelector(sel) {
      if (sel === '.eq-pickup') return pickupEl;
      if (sel === '.eq-drop') return dropEl;
      if (sel === '.eq-type') return typeEl;
      if (sel === '.eq-pax') return paxEl;
      if (sel === 'button[type="submit"]') return submitBtn;
      return null;
    },
  });

  const els = {
    'place-eq-error-alert': makeFakeElement('div', { hidden: true }),
    'place-eq-handoff': makeFakeElement('div', { hidden: true }),
    'place-eq-heading': makeFakeElement('p'),
    'place-eq-message': makeFakeElement('p'),
    'place-eq-wa-btn': makeFakeElement('a'),
  };

  const sandbox = createTrackerSandbox({
    url: 'https://gettaxikovai.in/place-isha-yoga-center-adiyogi-coimbatore.html',
    mockFetch,
  });
  const docListeners = new Map();
  const ctx = vm.createContext({
    window: { GTKTracking: sandbox.GTK, location: { origin: 'https://gettaxikovai.in', pathname: '/place-isha-yoga-center-adiyogi-coimbatore.html', search: '' } },
    document: {
      getElementById: (id) => els[id] || null,
      querySelector: (sel) => (sel === '.place-enquiry-form' ? form : null),
      addEventListener(type, fn) {
        if (!docListeners.has(type)) docListeners.set(type, []);
        docListeners.get(type).push(fn);
      },
    },
    fetch: mockFetch || (async () => ({ ok: false, status: 503, json: async () => ({ ok: false, error: 'DB unavailable' }) })),
    encodeURIComponent,
    Date,
    Math,
    String,
    Boolean,
    JSON,
    setTimeout: (fn) => { fn(); return 1; },
  });

  vm.runInContext(scriptCode, ctx, { filename: 'place.html#inline' });
  for (const fn of docListeners.get('DOMContentLoaded') || []) fn();
  await form.trigger('submit');
  return { els, pickupEl, dropEl, events: sandbox.events };
}

const results = [];
async function test(name, fn) {
  await fn();
  results.push({ name, status: 'PASS' });
  console.log(`PASS: ${name}`);
}

await test('1. HTTP 200 with confirmed persistence CAN fire generate_lead', async () => {
  const s = createTrackerSandbox();
  const res = s.GTK.trackFormLead({
    formId: 'mmt-planner-form',
    leadId: 'GTK-PERSIST1',
    httpStatus: 200,
    status: 'persisted',
    persisted: true,
    deliveryConfirmed: true,
    deliveryStatus: 'persisted',
    fingerprintInput: 'gandhipuram|ooty|2026-12-25',
  });
  assert.equal(res.fired, true);
  assert.equal(res.enquiryStage, 'confirmed_persisted');
  assert.equal(s.events.length, 1);
  assert.equal(s.events[0].name, 'generate_lead');
  assert.equal(s.events[0].params.delivery_status, 'persisted');
  assert.equal(s.events[0].params.gclid, 'TESTGCLID1');

  const formRun = await runMmtPlannerScenario({
    mockFetch: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        status: 'persisted',
        persisted: true,
        deliveryConfirmed: true,
        deliveryStatus: 'persisted',
        leadId: 'GTK-SRV100',
        enquiryId: 'GTK-SRV100',
        whatsappUrl: 'https://wa.me/919043700334?text=ok',
      }),
    }),
  });
  await formRun.submitOnce();
  assert.equal(formRun.leadEvents().length, 1);
  assert.equal(formRun.leadEvents()[0].params.lead_id, 'GTK-SRV100');
  assert.equal(formRun.els['mmt-error-alert'].classList.contains('hidden'), true);
});

await test('2. HTTP 200 with only prepared_for_dispatch CANNOT fire generate_lead', async () => {
  const s = createTrackerSandbox();
  const res = s.GTK.trackFormLead({
    formId: 'mmt-planner-form',
    leadId: 'GTK-PREP1',
    httpStatus: 200,
    status: 'prepared_for_dispatch',
    persisted: false,
    deliveryConfirmed: false,
    deliveryStatus: 'not_persisted',
    fingerprintInput: 'gandhipuram|ooty|2026-12-25',
  });
  assert.equal(res.fired, false);
  assert.equal(res.reason, 'prepared_for_dispatch_not_confirmed');
  assert.equal(s.events.length, 0);

  const formRun = await runMmtPlannerScenario({
    mockFetch: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        status: 'prepared_for_dispatch',
        persisted: false,
        deliveryConfirmed: false,
        deliveryStatus: 'not_persisted',
        enquiryId: 'GTK-PREP2',
        whatsappUrl: 'https://wa.me/919043700334?text=test',
      }),
    }),
  });
  await formRun.submitOnce();
  assert.equal(formRun.leadEvents().length, 0);
  assert.equal(formRun.els['mmt-error-alert'].classList.contains('hidden'), false);
  assert.match(formRun.els['mmt-error-alert'].textContent, /not.*confirm|not saved/i);
  assert.equal(formRun.els['mmt-pickup'].value, 'Gandhipuram');
  assert.equal(formRun.els['mmt-destination'].value, 'Ooty');
  assert.equal(formRun.els['mmt-phone'].value, '9876543210');
  assert.equal(formRun.els['mmt-status-heading'].textContent, 'Action Required — Not Yet Saved');
  assert.ok(formRun.els['mmt-status-wa-link'].href.startsWith('https://wa.me/919043700334'));
});

await test('3. HTTP 400 CANNOT fire generate_lead and preserves inputs', async () => {
  const s = createTrackerSandbox();
  const res = s.GTK.trackFormLead({
    formId: 'mmt-planner-form',
    leadId: 'GTK-400',
    httpStatus: 400,
    deliveryConfirmed: true,
    persisted: true,
  });
  assert.equal(res.fired, false);
  assert.equal(res.reason, 'http_error');
  assert.equal(s.events.length, 0);

  const formRun = await runMmtPlannerScenario({
    mockFetch: async () => ({
      ok: false,
      status: 400,
      json: async () => ({ ok: false, error: 'Invalid date range.' }),
    }),
  });
  await formRun.submitOnce();
  assert.equal(formRun.leadEvents().length, 0);
  assert.equal(formRun.els['mmt-error-alert'].classList.contains('hidden'), false);
  assert.match(formRun.els['mmt-error-alert'].textContent, /preserved/i);
  assert.equal(formRun.els['mmt-notes'].value, 'Window seat preference');
});

await test('4. HTTP 500 (JSON and non-JSON) CANNOT fire generate_lead and preserves inputs', async () => {
  const s = createTrackerSandbox();
  const res = s.GTK.trackFormLead({
    formId: 'mmt-planner-form',
    leadId: 'GTK-500',
    httpStatus: 500,
    deliveryConfirmed: true,
    persisted: true,
  });
  assert.equal(res.fired, false);
  assert.equal(res.reason, 'http_error');
  assert.equal(s.events.length, 0);

  const json500 = await runMmtPlannerScenario({
    mockFetch: async () => ({
      ok: false,
      status: 500,
      json: async () => ({ ok: false, error: 'Temporary server issue.' }),
    }),
  });
  await json500.submitOnce();
  assert.equal(json500.leadEvents().length, 0);
  assert.equal(json500.els['mmt-error-alert'].classList.contains('hidden'), false);
  assert.equal(json500.els['mmt-pickup'].value, 'Gandhipuram');

  const html500 = await runMmtPlannerScenario({
    mockFetch: async () => ({
      ok: false,
      status: 500,
      json: async () => { throw new SyntaxError('Unexpected token <'); },
    }),
  });
  await html500.submitOnce();
  assert.equal(html500.leadEvents().length, 0);
  assert.equal(html500.els['mmt-error-alert'].classList.contains('hidden'), false);
  assert.match(html500.els['mmt-error-alert'].textContent, /90437 00334/);
  assert.equal(html500.els['mmt-destination'].value, 'Ooty');
});

await test('5. Network failure CANNOT fire generate_lead, shows retry notice, preserves inputs', async () => {
  const s = createTrackerSandbox();
  const res = s.GTK.trackFormLead({
    formId: 'mmt-planner-form',
    leadId: 'GTK-NET',
    networkError: true,
  });
  assert.equal(res.fired, false);
  assert.equal(res.reason, 'network_error');
  assert.equal(s.events.length, 0);

  const formRun = await runMmtPlannerScenario({
    mockFetch: async () => { throw new TypeError('Failed to fetch'); },
  });
  await formRun.submitOnce();
  assert.equal(formRun.leadEvents().length, 0);
  assert.equal(formRun.els['mmt-error-alert'].classList.contains('hidden'), false);
  assert.match(formRun.els['mmt-error-alert'].textContent, /preserved/i);
  assert.equal(formRun.els['mmt-phone'].value, '9876543210');
  assert.ok(formRun.els['mmt-status-wa-link'].href.startsWith('https://wa.me/919043700334'));
});

await test('6. 404/405 fallback CANNOT fire generate_lead unless external delivery service confirms acceptance', async () => {
  const s = createTrackerSandbox();
  for (const code of [404, 405]) {
    const blocked = s.GTK.trackFormLead({
      formId: 'mmt-planner-form',
      leadId: `GTK-${code}`,
      httpStatus: code,
      submissionMode: 'static_host_fallback',
    });
    assert.equal(blocked.fired, false);
    assert.equal(s.events.length, 0);

    const formRun = await runMmtPlannerScenario({
      mockFetch: async () => ({
        ok: false,
        status: code,
        json: async () => { throw new Error('HTML 404/405'); },
      }),
    });
    await formRun.submitOnce();
    assert.equal(formRun.leadEvents().length, 0);
    assert.equal(formRun.els['mmt-error-alert'].classList.contains('hidden'), false);
    assert.equal(formRun.els['mmt-pickup'].value, 'Gandhipuram');
  }

  // External delivery service explicitly confirms acceptance despite static-host 404/405
  const accepted = s.GTK.trackFormLead({
    formId: 'mmt-planner-form',
    leadId: 'GTK-EXT404',
    httpStatus: 404,
    deliveryConfirmed: true,
    deliveryStatus: 'accepted',
    deliveryProvider: 'verified_email_api',
    deliveryReference: 'MSG-998811',
    fingerprintInput: 'ext-delivery-1',
  });
  assert.equal(accepted.fired, true);
  assert.equal(accepted.enquiryStage, 'external_delivery_accepted');
  assert.equal(s.events.length, 1);
  assert.equal(s.events[0].params.delivery_provider, 'verified_email_api');
});

await test('7. Duplicate confirmed submissions cannot generate duplicate leads (same ID, fingerprint, or refresh)', async () => {
  const local = createStorage();
  const session = createStorage();
  const s1 = createTrackerSandbox({ localStorage: local, sessionStorage: session });

  const first = s1.GTK.trackFormLead({
    formId: 'mmt-planner-form',
    leadId: 'GTK-DUP1',
    httpStatus: 200,
    status: 'persisted',
    persisted: true,
    deliveryConfirmed: true,
    deliveryStatus: 'persisted',
    fingerprintInput: 'rs puram|ooty|2026-12-25',
  });
  assert.equal(first.fired, true);

  const dupId = s1.GTK.trackFormLead({
    formId: 'mmt-planner-form',
    leadId: 'GTK-DUP1',
    httpStatus: 200,
    status: 'persisted',
    persisted: true,
    deliveryConfirmed: true,
    deliveryStatus: 'persisted',
    fingerprintInput: 'different|route|2026-12-26',
  });
  assert.equal(dupId.fired, false);
  assert.equal(dupId.reason, 'duplicate_lead_id');

  const dupFp = s1.GTK.trackFormLead({
    formId: 'mmt-planner-form',
    leadId: 'GTK-DUP2',
    httpStatus: 200,
    status: 'persisted',
    persisted: true,
    deliveryConfirmed: true,
    deliveryStatus: 'persisted',
    fingerprintInput: 'RS Puram|Ooty|2026-12-25',
  });
  assert.equal(dupFp.fired, false);
  assert.equal(dupFp.reason, 'duplicate_submission');
  assert.equal(s1.events.length, 1);

  // Simulated page refresh with same storage
  const s2 = createTrackerSandbox({ localStorage: local, sessionStorage: session });
  const afterRefresh = s2.GTK.trackFormLead({
    formId: 'mmt-planner-form',
    leadId: 'GTK-DUP1',
    httpStatus: 200,
    status: 'persisted',
    persisted: true,
    deliveryConfirmed: true,
    deliveryStatus: 'persisted',
    fingerprintInput: 'rs puram|ooty|2026-12-25',
  });
  assert.equal(afterRefresh.fired, false);
  assert.equal(s2.events.length, 0);

  // Confirmed form double-submit via #mmt-planner-form
  const formRun = await runMmtPlannerScenario({
    mockFetch: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        status: 'persisted',
        persisted: true,
        deliveryConfirmed: true,
        deliveryStatus: 'persisted',
        leadId: 'GTK-FORMDUP',
        enquiryId: 'GTK-FORMDUP',
        whatsappUrl: 'https://wa.me/919043700334?text=ok',
      }),
    }),
  });
  await formRun.submitOnce();
  await formRun.submitOnce();
  assert.equal(formRun.leadEvents().length, 1);
});

await test('8. Rejected unconfirmed attempt does NOT block a later confirmed retry', async () => {
  const s = createTrackerSandbox();
  const rejected = s.GTK.trackFormLead({
    formId: 'mmt-planner-form',
    leadId: 'GTK-RETRY1',
    httpStatus: 200,
    status: 'prepared_for_dispatch',
    persisted: false,
    deliveryConfirmed: false,
    fingerprintInput: 'peelamedu|munnar|2026-12-27',
  });
  assert.equal(rejected.fired, false);

  const confirmed = s.GTK.trackFormLead({
    formId: 'mmt-planner-form',
    leadId: 'GTK-RETRY1',
    httpStatus: 200,
    status: 'persisted',
    persisted: true,
    deliveryConfirmed: true,
    deliveryStatus: 'persisted',
    fingerprintInput: 'peelamedu|munnar|2026-12-27',
  });
  assert.equal(confirmed.fired, true);
  assert.equal(s.events.length, 1);
});

await test('9. contact.html and place-*.html forms persist via /api/enquiries, block generate_lead on failure, and never leak PII', async () => {
  const contactFail = await runContactFormScenario({
    mockFetch: async () => ({ ok: false, status: 503, json: async () => ({ ok: false, error: 'DB unavailable' }) }),
  });
  assert.equal(contactFail.events.filter((e) => e.name === 'generate_lead').length, 0);
  assert.equal(contactFail.els['contact-error-alert'].classList.contains('hidden'), false);
  assert.equal(contactFail.els['cust-name'].value, 'Ramesh Kumar');
  assert.equal(contactFail.els['cust-phone'].value, '9876543210');

  const contactOk = await runContactFormScenario({
    mockFetch: async () => ({
      ok: true,
      status: 201,
      json: async () => ({
        ok: true,
        status: 'persisted',
        persisted: true,
        deliveryConfirmed: true,
        deliveryStatus: 'persisted',
        leadId: 'GTK-20261221-AABBCCDD',
        whatsappUrl: 'https://wa.me/919043700334?text=ok',
      }),
    }),
  });
  const contactLeads = contactOk.events.filter((e) => e.name === 'generate_lead');
  assert.equal(contactLeads.length, 1);
  assert.equal(JSON.stringify(contactLeads[0]).includes('Ramesh'), false);
  assert.equal(JSON.stringify(contactLeads[0]).includes('9876543210'), false);

  const placeFail = await runPlaceFormScenario({
    mockFetch: async () => ({ ok: false, status: 503, json: async () => ({ ok: false, error: 'DB unavailable' }) }),
  });
  assert.equal(placeFail.events.filter((e) => e.name === 'generate_lead').length, 0);
  assert.equal(placeFail.els['place-eq-error-alert'].classList.contains('hidden'), false);
  assert.equal(placeFail.pickupEl.value, 'Coimbatore Airport');
  assert.equal(placeFail.dropEl.value, 'Isha Yoga Center');

  const placeOk = await runPlaceFormScenario({
    mockFetch: async () => ({
      ok: true,
      status: 201,
      json: async () => ({
        ok: true,
        status: 'persisted',
        persisted: true,
        deliveryConfirmed: true,
        deliveryStatus: 'persisted',
        leadId: 'GTK-20261221-11223344',
        whatsappUrl: 'https://wa.me/919043700334?text=ok',
      }),
    }),
  });
  assert.equal(placeOk.events.filter((e) => e.name === 'generate_lead').length, 1);
});

await test('10. phone_click & whatsapp_click preserve 9043700334, Call Reporting OFF, and strip PII', async () => {
  const s = createTrackerSandbox();
  const phoneEl = {
    id: '',
    getAttribute(k) {
      if (k === 'href') return 'tel:+919043700334';
      if (k === 'data-conversion-intent') return 'call';
      if (k === 'data-cta-location') return 'hero';
      return null;
    },
    closest() { return this; },
  };
  const phoneEvt = s.dispatchClick(phoneEl);
  assert.equal(phoneEvt.defaultPrevented, false);

  const waEl = {
    id: '',
    getAttribute(k) {
      if (k === 'href') return 'https://wa.me/919043700334?text=Name%3A%20Ramesh%20Phone%3A%209876543210';
      if (k === 'data-conversion-intent') return 'whatsapp';
      if (k === 'data-cta-location') return 'contact_form_handoff';
      return null;
    },
    closest() { return this; },
  };
  const waEvt = s.dispatchClick(waEl);
  assert.equal(waEvt.defaultPrevented, false);

  assert.equal(s.events.length, 2);
  assert.equal(s.events[0].name, 'phone_click');
  assert.equal(s.events[0].params.link_url, 'tel:+919043700334');
  assert.equal(s.events[0].params.call_tracking_mode, 'click_only_call_reporting_off');
  assert.equal('phone_number' in s.events[0].params, false);

  assert.equal(s.events[1].name, 'whatsapp_click');
  assert.equal(s.events[1].params.link_url, 'https://wa.me/919043700334');
  assert.equal(s.events[1].params.enquiry_stage, 'click_intent_only');
  assert.equal(JSON.stringify(s.events[1].params).includes('Ramesh'), false);
  assert.equal(JSON.stringify(s.events[1].params).includes('9876543210'), false);
});

await test('11. Static HTML audit: all 35 form pages use /api/enquiries and zero client_whatsapp_handoff tracking', async () => {
  const htmlFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
  let formPages = 0;
  for (const file of htmlFiles) {
    const content = fs.readFileSync(path.join(ROOT, file), 'utf8');
    if (content.includes('trackFormLead(')) {
      formPages++;
      assert.equal(content.includes('/api/enquiries'), true, `${file} must target /api/enquiries`);
      assert.equal(content.includes('backend_persisted'), true, `${file} must require backend_persisted`);
    }
    assert.equal(content.includes('client_whatsapp_handoff'), false, `${file} must not reference client_whatsapp_handoff`);
    assert.equal(content.includes('server_validated_whatsapp_handoff'), false, `${file} must not reference server_validated_whatsapp_handoff`);
  }
  assert.equal(formPages, 35);
});

await test('12. Optional analytics and advertising consent default to denied until an explicit choice', async () => {
  const s = createTrackerSandbox({ consented: false });
  assert.equal(s.GTK.getConsentState().analytics_storage, 'denied');
  assert.equal(s.GTK.getConsentState().ad_storage, 'denied');
  assert.equal(s.GTK.getConsentState().ad_user_data, 'denied');
  assert.equal(s.GTK.getConsentState().ad_personalization, 'denied');
  assert.equal(s.GTK.trackEvent('phone_click', {}), false);
  assert.equal(s.events.length, 0);

  s.GTK.setConsentState({
    analytics_storage: 'granted',
    ad_storage: 'granted',
    ad_user_data: 'granted',
    ad_personalization: 'granted',
  });
  assert.equal(s.GTK.getConsentState().analytics_storage, 'granted');
  assert.equal(s.GTK.trackEvent('phone_click', {}), true);
  assert.equal(s.events.length, 1);

  s.GTK.setConsentState({
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  assert.equal(s.GTK.getConsentState().analytics_storage, 'denied');
  assert.equal(s.GTK.trackEvent('phone_click', {}), false);
  assert.equal(s.events.length, 1);
});

console.log(`\nALL ${results.length} STAGE-TWO/THREE TRACKING TESTS PASSED.`);
