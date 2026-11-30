/**
 * Get Taxi Kovai — Google Ads Click Fraud & Suspicious IP Radar
 * Client-Side Telemetry & Anti-Click-Spam Monitor
 */
(function () {
  if (typeof window === 'undefined') return;

  // Set at build time by Vite. Missing configuration keeps telemetry disabled on Pages.
  var apiBase = String(window.GTK_SECURITY_API_BASE_URL || '').replace(/\/+$/, '');
  if (!apiBase) return;

  var startTime = performance.now();
  var urlParams = new URLSearchParams(window.location.search);
  var gclid = urlParams.get('gclid') || '';
  var isGoogleAd = Boolean(gclid || urlParams.get('utm_source') === 'google' || document.referrer.indexOf('google.') !== -1);
  var userInteracted = false;
  var initialBeaconSent = false;
  var clickEventId = 'clk_' + Date.now() + '_' + (
    window.crypto && window.crypto.randomUUID
      ? window.crypto.randomUUID().replace(/-/g, '')
      : Math.random().toString(36).slice(2, 14)
  );

  // Device category is coarse and does not request geolocation.
  var ua = navigator.userAgent || '';
  var deviceType = /Mobi|Android|iPhone|iPad/i.test(ua) ? 'mobile' : /Tablet|iPad/i.test(ua) ? 'tablet' : 'desktop';

  // 4. Send Initial Log Beacon
  function sendInitialBeacon() {
    if (initialBeaconSent) return;
    initialBeaconSent = true;
    var payload = {
      id: clickEventId,
      isGoogleAd: isGoogleAd,
      gclid: gclid,
      source: isGoogleAd ? 'Google Ads Search' : (document.referrer ? 'Referral' : 'Direct'),
      landingPage: window.location.pathname,
      userAgent: ua,
      deviceType: deviceType,
      dwellSeconds: 0,
      interacted: false,
    };

    fetch(apiBase + '/api/security/log-click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    })
      .catch(function () {});
  }

  // 5. Send Dwell / Interaction Update
  function sendUpdateBeacon(isUnload) {
    var dwellSec = Math.round((performance.now() - startTime) / 100) / 10;
    var payload = JSON.stringify({
      id: clickEventId,
      dwellSeconds: dwellSec,
      interacted: userInteracted,
    });

    if (isUnload && navigator.sendBeacon) {
      navigator.sendBeacon(apiBase + '/api/security/update-dwell', payload);
    } else {
      fetch(apiBase + '/api/security/update-dwell', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(function () {});
    }
  }

  // 6. Interaction Listeners (Call, WhatsApp, Scroll, Forms)
  function markInteraction() {
    if (!userInteracted) {
      userInteracted = true;
      sendUpdateBeacon(false);
    }
  }

  document.addEventListener('scroll', markInteraction, { passive: true, once: true });
  document.addEventListener('touchstart', markInteraction, { passive: true, once: true });

  // Anti-Spam Click Throttle on Call & WhatsApp buttons
  var lastClickTime = 0;
  document.addEventListener('click', function (e) {
    var target = e.target.closest('a[href^="tel:"], a[href*="wa.me"], button[type="submit"]');
    if (target) {
      markInteraction();
      var now = Date.now();
      if (now - lastClickTime < 1000) {
        // Rapid multiple click spam within 1 second detected
        sendUpdateBeacon(false);
      }
      lastClickTime = now;
    }
  });

  // Track unload / visibility changes
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      sendInitialBeacon();
      sendUpdateBeacon(true);
    }
  });

  window.addEventListener('beforeunload', function () {
    sendInitialBeacon();
    sendUpdateBeacon(true);
  });

  // Start tracking
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    sendInitialBeacon();
  } else {
    document.addEventListener('DOMContentLoaded', sendInitialBeacon);
  }
})();
