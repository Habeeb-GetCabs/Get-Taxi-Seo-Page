/**
 * Get Taxi Kovai — Centralized Conversion Tracking & Attribution Module
 *
 * Non-negotiable guarantees:
 * - Official business phone remains 9043700334 (+919043700334). No Google forwarding numbers.
 * - Reuses existing gtag.js (G-387L71HHYR / AW-17918498714 / GT-5NR4LTD2). No invented IDs.
 * - Single-channel dispatch via window.gtag('event', ...) to prevent dataLayer/GTM double counting.
 * - Strict PII protection: never sends customer names, customer phone numbers, emails,
 *   pickup addresses, notes, or raw WhatsApp ?text= query strings to GA4 / dataLayer.
 * - Accurate event semantics:
 *     - phone_click: website phone-button click only (NOT a connected/completed call)
 *     - whatsapp_click: website WhatsApp-button click only (NOT a received enquiry)
 *     - generate_lead: fired ONLY when delivery is explicitly confirmed (either
 *       backend receipt + persistence, or explicit external delivery service acceptance),
 *       with deduplication across double-clicks, page refreshes, and repeat submissions.
 *       NEVER fired for local WhatsApp handoffs, prepared_for_dispatch, HTTP 4xx/5xx,
 *       static-host 404/405 fallbacks, or network failures.
 *   Does NOT emit booking_confirmed, booking_cancelled, trip_completed, or
 *   whatsapp_enquiry_received without a verified backend/webhook source.
 */
(function (root) {
  'use strict';

  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (root.GTKTracking && root.GTKTracking.__initialized) return;

  var OFFICIAL_TEL_URL = 'tel:+919043700334';
  var OFFICIAL_WA_URL = 'https://wa.me/919043700334';

  var ATTR_STORAGE_KEY = 'gtk_attribution_v1';
  var FIRED_LEADS_KEY = 'gtk_fired_leads_v1';
  var LEAD_FINGERPRINTS_KEY = 'gtk_lead_fingerprints_v1';

  var ATTR_TTL_MS = 90 * 24 * 60 * 60 * 1000; // 90 days
  var FINGERPRINT_TTL_MS = 30 * 60 * 1000; // 30 minutes
  var CLICK_DEBOUNCE_MS = 1200;
  var MAX_STORED_IDS = 50;

  var recentClickTimestamps = Object.create(null);
  var inMemoryLeads = Object.create(null);
  var inMemoryFingerprints = Object.create(null);
  var inMemoryAttribution = null;

  function safeStorageGet(store, key) {
    try {
      return store ? store.getItem(key) : null;
    } catch (_e) {
      return null;
    }
  }

  function safeStorageSet(store, key, value) {
    try {
      if (store) store.setItem(key, value);
    } catch (_e) {
      // ignore quota / privacy mode failures
    }
  }

  function safeStorageRemove(store, key) {
    try {
      if (store) store.removeItem(key);
    } catch (_e) {
      // ignore
    }
  }

  function getLocalStorage() {
    try {
      return window.localStorage;
    } catch (_e) {
      return null;
    }
  }

  function getSessionStorage() {
    try {
      return window.sessionStorage;
    } catch (_e) {
      return null;
    }
  }

  function getConsentState() {
    var state = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };

    try {
      if (window.GTK_CONSENT && typeof window.GTK_CONSENT === 'object') {
        if (window.GTK_CONSENT.analytics_storage === 'denied') state.analytics_storage = 'denied';
        if (window.GTK_CONSENT.ad_storage === 'denied') state.ad_storage = 'denied';
      }

      var stored = safeStorageGet(getLocalStorage(), 'gtk_consent');
      if (stored) {
        var parsed = JSON.parse(stored);
        ['analytics_storage', 'ad_storage', 'ad_user_data', 'ad_personalization'].forEach(function (key) {
          if (parsed && parsed[key] === 'denied') state[key] = 'denied';
          else if (parsed && parsed.consent_version === 2 && parsed[key] === 'granted') state[key] = 'granted';
        });
      }

      // Respect any Google Consent Mode updates already pushed to dataLayer
      if (Array.isArray(window.dataLayer)) {
        for (var i = 0; i < window.dataLayer.length; i++) {
          var entry = window.dataLayer[i];
          if (entry && entry[0] === 'consent' && (entry[1] === 'default' || entry[1] === 'update') && entry[2]) {
            if (entry[2].analytics_storage === 'denied' || entry[2].analytics_storage === 'granted') {
              state.analytics_storage = entry[2].analytics_storage;
            }
            ['ad_storage', 'ad_user_data', 'ad_personalization'].forEach(function (key) {
              if (entry[2][key] === 'denied' || entry[2][key] === 'granted') state[key] = entry[2][key];
            });
          }
        }
      }
    } catch (_e) {
      // keep defaults
    }

    return state;
  }

  function isAnalyticsAllowed() {
    return getConsentState().analytics_storage !== 'denied';
  }

  function looksLikePii(str) {
    if (!str) return false;
    if (str.indexOf('@') !== -1) return true;
    var digitsOnly = str.replace(/\D/g, '');
    if (digitsOnly.length >= 10 && digitsOnly.length <= 15 && /^[+\d\s\-().]+$/.test(str.trim())) {
      return true;
    }
    return false;
  }

  function sanitizeParamValue(value, maxLen) {
    if (value === null || value === undefined) return '';
    var cleaned = String(value)
      .replace(/[\r\n\t<>]/g, ' ')
      .trim()
      .slice(0, maxLen || 150);
    if (!cleaned || looksLikePii(cleaned)) return '';
    return cleaned;
  }

  function sanitizeClickId(value) {
    if (!value) return '';
    var cleaned = String(value).trim().slice(0, 150);
    if (!/^[a-zA-Z0-9._-]+$/.test(cleaned)) return '';
    return cleaned;
  }

  function getCleanPageUrl() {
    try {
      return window.location.origin + window.location.pathname;
    } catch (_e) {
      return window.location.pathname || '/';
    }
  }

  function getCleanPagePath() {
    return window.location.pathname || '/';
  }

  function sanitizeLinkUrl(rawHref, intent) {
    if (intent === 'phone') return OFFICIAL_TEL_URL;
    if (intent === 'whatsapp') return OFFICIAL_WA_URL;
    if (!rawHref) return '';
    try {
      var trimmed = String(rawHref).trim();
      if (trimmed.toLowerCase().indexOf('tel:') === 0) return OFFICIAL_TEL_URL;
      if (trimmed.toLowerCase().indexOf('wa.me/') !== -1 || trimmed.toLowerCase().indexOf('api.whatsapp.com') !== -1) {
        return OFFICIAL_WA_URL;
      }
      var parsed = new URL(trimmed, window.location.origin);
      return parsed.origin + parsed.pathname;
    } catch (_e) {
      return '';
    }
  }

  function readStoredAttribution() {
    if (!isAnalyticsAllowed()) return inMemoryAttribution;
    var raw = safeStorageGet(getLocalStorage(), ATTR_STORAGE_KEY) || safeStorageGet(getSessionStorage(), ATTR_STORAGE_KEY);
    if (!raw) return inMemoryAttribution;
    try {
      var data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return null;
      if (data.expires_at && Date.now() > Number(data.expires_at)) {
        safeStorageRemove(getLocalStorage(), ATTR_STORAGE_KEY);
        safeStorageRemove(getSessionStorage(), ATTR_STORAGE_KEY);
        return null;
      }
      return data;
    } catch (_e) {
      return null;
    }
  }

  function writeStoredAttribution(data) {
    inMemoryAttribution = data;
    if (!isAnalyticsAllowed()) return;
    var serialized = JSON.stringify(data);
    safeStorageSet(getLocalStorage(), ATTR_STORAGE_KEY, serialized);
    safeStorageSet(getSessionStorage(), ATTR_STORAGE_KEY, serialized);
  }

  function captureAttributionFromUrl() {
    var existing = readStoredAttribution() || {};
    var nowIso = new Date().toISOString();
    var params;
    try {
      params = new URLSearchParams(window.location.search || '');
    } catch (_e) {
      params = null;
    }

    var incoming = {
      gclid: params ? sanitizeClickId(params.get('gclid')) : '',
      gbraid: params ? sanitizeClickId(params.get('gbraid')) : '',
      wbraid: params ? sanitizeClickId(params.get('wbraid')) : '',
      utm_source: params ? sanitizeParamValue(params.get('utm_source'), 100) : '',
      utm_medium: params ? sanitizeParamValue(params.get('utm_medium'), 100) : '',
      utm_campaign: params ? sanitizeParamValue(params.get('utm_campaign'), 120) : '',
    };

    var hasIncomingCampaign = Boolean(
      incoming.gclid ||
      incoming.gbraid ||
      incoming.wbraid ||
      incoming.utm_source ||
      incoming.utm_medium ||
      incoming.utm_campaign
    );

    var merged = {
      gclid: hasIncomingCampaign ? incoming.gclid : (existing.gclid || ''),
      gbraid: hasIncomingCampaign ? incoming.gbraid : (existing.gbraid || ''),
      wbraid: hasIncomingCampaign ? incoming.wbraid : (existing.wbraid || ''),
      utm_source: hasIncomingCampaign ? incoming.utm_source : (existing.utm_source || ''),
      utm_medium: hasIncomingCampaign ? incoming.utm_medium : (existing.utm_medium || ''),
      utm_campaign: hasIncomingCampaign ? incoming.utm_campaign : (existing.utm_campaign || ''),
      landing_page: hasIncomingCampaign
        ? getCleanPagePath()
        : (existing.landing_page || getCleanPagePath()),
      first_seen_at: existing.first_seen_at || nowIso,
      last_touch_at: hasIncomingCampaign ? nowIso : (existing.last_touch_at || existing.first_seen_at || nowIso),
      original_enquiry_timestamp: existing.original_enquiry_timestamp || '',
      expires_at: Date.now() + ATTR_TTL_MS,
    };

    // Preserve previous click IDs only if incoming has UTM without click ID?
    // Keep clean last-non-direct campaign semantics so mismatched click IDs are never mixed.
    writeStoredAttribution(merged);
    return merged;
  }

  function getAttribution() {
    var data = readStoredAttribution() || captureAttributionFromUrl();
    var out = {
      landing_page: data.landing_page || getCleanPagePath(),
    };
    if (data.gclid) out.gclid = data.gclid;
    if (data.gbraid) out.gbraid = data.gbraid;
    if (data.wbraid) out.wbraid = data.wbraid;
    if (data.utm_source) out.utm_source = data.utm_source;
    if (data.utm_medium) out.utm_medium = data.utm_medium;
    if (data.utm_campaign) out.utm_campaign = data.utm_campaign;
    if (data.original_enquiry_timestamp) out.original_enquiry_timestamp = data.original_enquiry_timestamp;
    return out;
  }

  function stampOriginalEnquiryTimestamp(timestampIso) {
    var data = readStoredAttribution() || captureAttributionFromUrl();
    if (!data.original_enquiry_timestamp) {
      data.original_enquiry_timestamp = timestampIso || new Date().toISOString();
      data.expires_at = Date.now() + ATTR_TTL_MS;
      writeStoredAttribution(data);
    }
    return data.original_enquiry_timestamp;
  }

  function inferCtaLocation(el) {
    var explicit = el.getAttribute('data-cta-location');
    if (explicit) return sanitizeParamValue(explicit, 60);

    var id = el.id || '';
    if (id === 'contact-wa-link') return 'contact_form_handoff';
    if (id === 'mmt-status-wa-link') return 'trip_planner_handoff';
    if (id === 'place-eq-wa-btn') return 'place_enquiry_handoff';
    if (id === 'calc-whatsapp-btn') return 'fare_calculator';
    if (id === 'oneway-whatsapp-cta') return 'oneway_calculator';
    if (id === 'hourly-whatsapp-btn') return 'hourly_calculator';

    if (el.closest('#mobile-menu')) return 'header_mobile_menu';
    if (el.closest('header')) return 'header_desktop';
    if (el.closest('.sm\\:hidden.fixed.bottom-0')) return 'sticky_mobile_bar';
    if (el.closest('.fixed.bottom-5.right-5')) return 'floating_desktop';
    if (el.closest('footer')) return 'footer';
    if (el.closest('form')) return 'form_section';
    if (el.closest('.bg-slate-900.text-slate-300')) return 'top_bar';

    var section = el.closest('section');
    if (section) {
      if (section.id) return 'section_' + sanitizeParamValue(section.id, 40);
      var allSections = document.querySelectorAll('main section');
      if (allSections.length && section === allSections[0]) return 'hero';
    }
    return 'page_content';
  }

  function inferCtaId(el, ctaLocation, intent) {
    var explicit = el.getAttribute('data-cta-id');
    if (explicit) return sanitizeParamValue(explicit, 80);
    if (el.id) return sanitizeParamValue(el.id, 80);
    return sanitizeParamValue(ctaLocation + '_' + intent, 80);
  }

  function hashString(input) {
    // Non-reversible FNV-1a 32-bit hash for client-side duplicate detection without storing PII
    var str = String(input || '');
    var hash = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
    }
    return 'h' + (hash >>> 0).toString(16);
  }

  function readJsonArray(store, key) {
    var raw = safeStorageGet(store, key);
    if (!raw) return [];
    try {
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_e) {
      return [];
    }
  }

  function hasFiredLeadId(leadId) {
    if (!leadId) return false;
    if (inMemoryLeads[leadId]) return true;
    var sessionIds = readJsonArray(getSessionStorage(), FIRED_LEADS_KEY);
    if (sessionIds.indexOf(leadId) !== -1) return true;
    var localIds = readJsonArray(getLocalStorage(), FIRED_LEADS_KEY);
    return localIds.indexOf(leadId) !== -1;
  }

  function recordFiredLeadId(leadId) {
    if (!leadId) return;
    inMemoryLeads[leadId] = true;
    if (!isAnalyticsAllowed()) return;
    var stores = [getSessionStorage(), getLocalStorage()];
    for (var s = 0; s < stores.length; s++) {
      var arr = readJsonArray(stores[s], FIRED_LEADS_KEY);
      if (arr.indexOf(leadId) === -1) {
        arr.unshift(leadId);
        if (arr.length > MAX_STORED_IDS) arr.length = MAX_STORED_IDS;
        safeStorageSet(stores[s], FIRED_LEADS_KEY, JSON.stringify(arr));
      }
    }
  }

  function isDuplicateFingerprint(fpHash) {
    if (!fpHash) return false;
    var now = Date.now();
    if (inMemoryFingerprints[fpHash] && now - inMemoryFingerprints[fpHash] < FINGERPRINT_TTL_MS) {
      return true;
    }
    var list = readJsonArray(getSessionStorage(), LEAD_FINGERPRINTS_KEY);
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].hash === fpHash && now - Number(list[i].at || 0) < FINGERPRINT_TTL_MS) {
        return true;
      }
    }
    return false;
  }

  function recordFingerprint(fpHash) {
    if (!fpHash) return;
    var now = Date.now();
    inMemoryFingerprints[fpHash] = now;
    if (!isAnalyticsAllowed()) return;
    var list = readJsonArray(getSessionStorage(), LEAD_FINGERPRINTS_KEY).filter(function (item) {
      return item && now - Number(item.at || 0) < FINGERPRINT_TTL_MS;
    });
    list.unshift({ hash: fpHash, at: now });
    if (list.length > MAX_STORED_IDS) list.length = MAX_STORED_IDS;
    safeStorageSet(getSessionStorage(), LEAD_FINGERPRINTS_KEY, JSON.stringify(list));
  }

  /**
   * Single-channel GA4 / Google Ads event dispatcher.
   * Uses window.gtag('event', ...) directly — does NOT separately push a duplicate object
   * to window.dataLayer because gtag() itself pushes to window.dataLayer.
   */
  function dispatchEvent(eventName, params) {
    if (!isAnalyticsAllowed()) return false;
    var cleanParams = Object.assign({}, params || {});
    // Defensive scrub: never allow known PII or free-text trip address keys in analytics payloads
    var blockedKeys = [
      'name', 'customer_name', 'customerName', 'passenger_name',
      'phone', 'phone_number', 'customer_phone', 'customerPhone', 'passenger_phone', 'mobile',
      'email', 'address', 'pickup_address', 'pickup', 'destination', 'drop',
      'notes', 'customer_notes', 'message', 'text',
    ];
    for (var i = 0; i < blockedKeys.length; i++) {
      if (Object.prototype.hasOwnProperty.call(cleanParams, blockedKeys[i])) {
        delete cleanParams[blockedKeys[i]];
      }
    }

    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, cleanParams);
    } else {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(['event', eventName, cleanParams]);
    }
    return true;
  }

  function trackPhoneOrWhatsAppClick(el, intent, rawHref) {
    var ctaLocation = inferCtaLocation(el);
    var ctaId = inferCtaId(el, ctaLocation, intent);
    var eventName = intent === 'phone' ? 'phone_click' : 'whatsapp_click';
    var cleanUrl = sanitizeLinkUrl(rawHref, intent);
    var dedupKey = eventName + ':' + ctaId + ':' + cleanUrl;
    var now = Date.now();

    if (recentClickTimestamps[dedupKey] && now - recentClickTimestamps[dedupKey] < CLICK_DEBOUNCE_MS) {
      return false;
    }
    recentClickTimestamps[dedupKey] = now;

    var attr = getAttribution();
    var payload = Object.assign({
      event_category: 'engagement',
      event_label: getCleanPagePath(),
      page_url: getCleanPageUrl(),
      page_path: getCleanPagePath(),
      link_url: cleanUrl,
      click_timestamp: new Date(now).toISOString(),
      cta_location: ctaLocation,
      cta_id: ctaId,
    }, attr);

    if (intent === 'phone') {
      payload.call_tracking_mode = 'click_only_call_reporting_off';
    } else {
      payload.enquiry_stage = 'click_intent_only';
    }

    return dispatchEvent(eventName, payload);
  }

  var UNCONFIRMED_SUBMISSION_MODES = {
    client_whatsapp_handoff: true,
    server_validated_whatsapp_handoff: true,
    static_host_fallback: true,
    network_fallback: true,
  };

  function isConfirmedEnquiryResponse(httpStatus, data) {
    var statusCode = Number(httpStatus);
    if (!Number.isFinite(statusCode) || statusCode < 200 || statusCode >= 300) {
      return { confirmed: false, reason: 'http_error', httpStatus: statusCode };
    }
    if (!data || typeof data !== 'object' || data.ok !== true) {
      return { confirmed: false, reason: 'invalid_response', httpStatus: statusCode };
    }

    var provider = sanitizeParamValue(data.deliveryProvider || '', 60);
    var reference = sanitizeParamValue(data.deliveryReference || '', 80);
    if (data.deliveryConfirmed === true && data.deliveryStatus === 'accepted' && provider && reference) {
      return {
        confirmed: true,
        deliveryStatus: 'accepted',
        persisted: data.persisted === true,
        deliveryProvider: provider,
        deliveryReference: reference,
        enquiryStage: 'external_delivery_accepted',
      };
    }

    if (data.status === 'prepared_for_dispatch' || data.deliveryStatus === 'prepared_for_dispatch' || data.deliveryStatus === 'not_persisted') {
      return { confirmed: false, reason: 'prepared_for_dispatch_not_confirmed', httpStatus: statusCode };
    }

    if (data.deliveryConfirmed === true && data.persisted === true) {
      return {
        confirmed: true,
        deliveryStatus: 'persisted',
        persisted: true,
        enquiryStage: 'confirmed_persisted',
      };
    }

    return { confirmed: false, reason: 'delivery_not_confirmed', httpStatus: statusCode };
  }

  function evaluateLeadDeliveryConfirmation(options) {
    if (!options || typeof options !== 'object') {
      return { confirmed: false, reason: 'invalid_options' };
    }

    // Explicit external delivery service acceptance (e.g., confirmed webhook/email/CRM API)
    var provider = sanitizeParamValue(options.deliveryProvider || '', 60);
    var reference = sanitizeParamValue(options.deliveryReference || '', 80);
    if (
      options.deliveryConfirmed === true &&
      options.deliveryStatus === 'accepted' &&
      provider &&
      reference
    ) {
      return {
        confirmed: true,
        deliveryStatus: 'accepted',
        persisted: options.persisted === true,
        deliveryProvider: provider,
        deliveryReference: reference,
        enquiryStage: 'external_delivery_accepted',
      };
    }

    if (options.networkError === true) {
      return { confirmed: false, reason: 'network_error' };
    }

    var rawStatus = String(options.status || '').toLowerCase();
    var rawDeliveryStatus = String(options.deliveryStatus || '').toLowerCase();
    if (
      rawStatus === 'prepared_for_dispatch' ||
      rawDeliveryStatus === 'prepared_for_dispatch' ||
      rawDeliveryStatus === 'not_persisted'
    ) {
      return { confirmed: false, reason: 'prepared_for_dispatch_not_confirmed' };
    }

    if (options.httpStatus !== undefined && options.httpStatus !== null) {
      var httpCode = Number(options.httpStatus);
      if (!Number.isFinite(httpCode) || httpCode < 200 || httpCode >= 300) {
        return { confirmed: false, reason: 'http_error', httpStatus: httpCode };
      }
    }

    var mode = String(options.submissionMode || '').toLowerCase();
    if (UNCONFIRMED_SUBMISSION_MODES[mode]) {
      return { confirmed: false, reason: 'unconfirmed_submission_mode' };
    }

    if (options.deliveryConfirmed === true && options.persisted === true && (!rawDeliveryStatus || rawDeliveryStatus === 'persisted')) {
      return {
        confirmed: true,
        deliveryStatus: 'persisted',
        persisted: true,
        enquiryStage: 'confirmed_persisted',
      };
    }

    return { confirmed: false, reason: 'delivery_not_confirmed' };
  }

  function trackFormLead(options) {
    if (!options || typeof options !== 'object') return { fired: false, reason: 'invalid_options' };
    var confirmation = evaluateLeadDeliveryConfirmation(options);
    if (!confirmation.confirmed) {
      return { fired: false, reason: confirmation.reason, leadId: sanitizeParamValue(options.leadId || '', 64) };
    }

    var formId = sanitizeParamValue(options.formId || 'enquiry_form', 80);
    var leadId = sanitizeParamValue(options.leadId || '', 64) || ('GTK-' + Date.now().toString(36).toUpperCase().slice(-6));

    if (hasFiredLeadId(leadId)) {
      return { fired: false, reason: 'duplicate_lead_id', leadId: leadId };
    }

    var fpHash = options.fingerprintInput
      ? hashString(formId + '|' + String(options.fingerprintInput).toLowerCase().replace(/\s+/g, ' ').trim())
      : '';

    if (fpHash && isDuplicateFingerprint(fpHash)) {
      return { fired: false, reason: 'duplicate_submission', leadId: leadId };
    }

    var nowIso = new Date().toISOString();
    var originalEnquiryTs = stampOriginalEnquiryTimestamp(nowIso);
    var attr = getAttribution();
    attr.original_enquiry_timestamp = originalEnquiryTs;

    var payload = Object.assign({
      event_category: 'lead',
      event_label: getCleanPagePath(),
      lead_id: leadId,
      form_id: formId,
      form_type: sanitizeParamValue(options.formType || 'enquiry', 60),
      trip_type: sanitizeParamValue(options.tripType || '', 80),
      vehicle_type: sanitizeParamValue(options.vehicleType || '', 80),
      submission_mode: sanitizeParamValue(
        options.submissionMode || (confirmation.deliveryStatus === 'accepted' ? 'external_service_accepted' : 'backend_persisted'),
        60
      ),
      delivery_status: confirmation.deliveryStatus,
      enquiry_stage: confirmation.enquiryStage,
      page_url: getCleanPageUrl(),
      page_path: getCleanPagePath(),
      event_timestamp: nowIso,
    }, attr);

    if (confirmation.deliveryProvider) {
      payload.delivery_provider = confirmation.deliveryProvider;
    }

    var dispatched = dispatchEvent('generate_lead', payload);
    if (dispatched) {
      recordFiredLeadId(leadId);
      if (fpHash) recordFingerprint(fpHash);
    }
    return {
      fired: dispatched,
      reason: dispatched ? 'dispatched' : 'consent_denied',
      leadId: leadId,
      enquiryStage: confirmation.enquiryStage,
    };
  }

  function resolveEnquiriesEndpoint() {
    var apiBase = '';
    try {
      apiBase = String(window.GTK_SECURITY_API_BASE_URL || '').trim().replace(/\/+$/, '');
    } catch (_e) {
      apiBase = '';
    }
    return apiBase ? apiBase + '/api/enquiries' : '/api/enquiries';
  }

  function createIdempotencyKey() {
    var suffix = '';
    try {
      if (window.crypto && typeof window.crypto.randomUUID === 'function') {
        suffix = window.crypto.randomUUID().replace(/-/g, '');
      }
    } catch (_e) {
      suffix = '';
    }
    if (!suffix) {
      suffix = Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 12);
    }
    return ('idem_' + suffix).slice(0, 80);
  }

  async function submitEnquiryToBackend(rawPayload) {
    var endpoint = resolveEnquiriesEndpoint();
    var body = Object.assign({}, rawPayload || {}, {
      pagePath: getCleanPagePath(),
      attribution: getAttribution(),
    });
    if (!body.idempotencyKey || !/^idem_[a-zA-Z0-9_-]{12,100}$/.test(String(body.idempotencyKey))) {
      body.idempotencyKey = createIdempotencyKey();
    }

    var res;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch (_netErr) {
      return {
        confirmed: false,
        reason: 'network_error',
        error: 'Unable to reach the server right now. Your details are preserved in the form — please retry, WhatsApp, or call +91 90437 00334.',
      };
    }

    if (res.status === 404 || res.status === 405) {
      return {
        confirmed: false,
        reason: 'endpoint_unavailable',
        httpStatus: res.status,
        error: 'Online enquiry saving is unavailable on this host right now. Your details are preserved in the form — please retry, send via WhatsApp below, or call +91 90437 00334.',
      };
    }

    var data = null;
    try {
      data = await res.json();
    } catch (_jsonErr) {
      return {
        confirmed: false,
        reason: res.status >= 500 ? 'server_error' : 'invalid_response',
        httpStatus: res.status,
        error: 'Server returned an unexpected response while saving your enquiry. Your details are preserved in the form — please retry, WhatsApp, or call +91 90437 00334.',
      };
    }

    if (!res.ok || !data || data.ok !== true) {
      var reason = res.status === 400 ? 'validation_error' : res.status === 429 ? 'rate_limited' : 'server_error';
      return {
        confirmed: false,
        reason: reason,
        httpStatus: res.status,
        data: data,
        error: (data && data.error ? String(data.error) + ' ' : 'Could not save your enquiry right now. ') + 'Your details are preserved in the form.',
      };
    }

    var check = isConfirmedEnquiryResponse(res.status, data);
    if (!check.confirmed) {
      return {
        confirmed: false,
        reason: check.reason || 'delivery_not_confirmed',
        httpStatus: res.status,
        data: data,
        error: 'Online delivery could not be confirmed automatically (not saved on our server). Your details are preserved in the form — please retry, send via WhatsApp below, or call +91 90437 00334.',
      };
    }

    return {
      confirmed: true,
      httpStatus: res.status,
      data: data,
      leadId: sanitizeParamValue(data.leadId || data.enquiryId || '', 64),
      deliveryStatus: check.deliveryStatus,
      persisted: check.persisted === true,
      deliveryProvider: check.deliveryProvider || '',
      deliveryReference: check.deliveryReference || '',
      duplicate: data.duplicate === true,
    };
  }

  function handleDocumentClick(e) {
    var target = e && e.target && e.target.closest
      ? e.target.closest('[data-conversion-intent], a[href^="tel:"], a[href*="wa.me/"], a[href*="api.whatsapp.com/"]')
      : null;
    if (!target) return;

    var rawHref = target.getAttribute('href') || '';
    var rawIntent = (target.getAttribute('data-conversion-intent') || '').toLowerCase();
    var intent = '';

    if (rawIntent === 'call' || rawIntent === 'phone' || rawHref.toLowerCase().indexOf('tel:') === 0) {
      intent = 'phone';
    } else if (
      rawIntent === 'whatsapp' ||
      rawHref.toLowerCase().indexOf('wa.me/') !== -1 ||
      rawHref.toLowerCase().indexOf('api.whatsapp.com/') !== -1
    ) {
      intent = 'whatsapp';
    }

    if (!intent) return;
    // Never preventDefault — normal telephone dialer (9043700334) and WhatsApp links must work normally.
    trackPhoneOrWhatsAppClick(target, intent, rawHref);
  }

  // Capture attribution immediately on script execution
  captureAttributionFromUrl();

  // Single delegated click listener for all phone and WhatsApp links (including dynamic links)
  document.addEventListener('click', handleDocumentClick, { capture: true, passive: true });

  root.GTKTracking = {
    __initialized: true,
    version: '1.2.0',
    getAttribution: getAttribution,
    getConsentState: getConsentState,
    setConsentState: function (nextConsent) {
      if (!nextConsent || typeof nextConsent !== 'object') return;
      var cleaned = {
        analytics_storage: nextConsent.analytics_storage === 'granted' ? 'granted' : 'denied',
        ad_storage: nextConsent.ad_storage === 'granted' ? 'granted' : 'denied',
        ad_user_data: nextConsent.ad_user_data === 'granted' ? 'granted' : 'denied',
        ad_personalization: nextConsent.ad_personalization === 'granted' ? 'granted' : 'denied',
        consent_version: 2,
        updated_at: new Date().toISOString(),
      };
      safeStorageSet(getLocalStorage(), 'gtk_consent', JSON.stringify(cleaned));
      window.GTK_CONSENT = cleaned;
      if (cleaned.analytics_storage === 'denied') {
        safeStorageRemove(getLocalStorage(), ATTR_STORAGE_KEY);
        safeStorageRemove(getSessionStorage(), ATTR_STORAGE_KEY);
        safeStorageRemove(getLocalStorage(), FIRED_LEADS_KEY);
        safeStorageRemove(getSessionStorage(), FIRED_LEADS_KEY);
        safeStorageRemove(getSessionStorage(), LEAD_FINGERPRINTS_KEY);
      }
      if (typeof window.gtag === 'function') {
        window.gtag('consent', 'update', cleaned);
      }
    },
    sanitizeLinkUrl: sanitizeLinkUrl,
    resolveEnquiriesEndpoint: resolveEnquiriesEndpoint,
    createIdempotencyKey: createIdempotencyKey,
    submitEnquiryToBackend: submitEnquiryToBackend,
    isConfirmedEnquiryResponse: isConfirmedEnquiryResponse,
    evaluateLeadDeliveryConfirmation: evaluateLeadDeliveryConfirmation,
    trackFormLead: trackFormLead,
    trackPhoneOrWhatsAppClick: trackPhoneOrWhatsAppClick,
    trackEvent: dispatchEvent,
    hashString: hashString,
  };
})(window);
