(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.GTKConsentManager && window.GTKConsentManager.initialized) return;
  var STORAGE_KEY = 'gtk_consent';
  var KEYS = ['analytics_storage', 'ad_storage', 'ad_user_data', 'ad_personalization'];
  var choice = null;

  function readChoice() {
    try {
      var saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
      return saved && saved.consent_version === 2 ? saved : null;
    } catch (_error) { return null; }
  }

  function choose(granted) {
    var next = {};
    KEYS.forEach(function (key) { next[key] = granted ? 'granted' : 'denied'; });
    if (window.GTKTracking && typeof window.GTKTracking.setConsentState === 'function') {
      window.GTKTracking.setConsentState(next);
    } else {
      next.consent_version = 2;
      next.updated_at = new Date().toISOString();
      try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch (_error) {}
      if (typeof window.gtag === 'function') window.gtag('consent', 'update', next);
    }
    choice = readChoice() || next;
    var panel = document.getElementById('gtk-cookie-consent');
    if (panel) panel.remove();
    addSettingsButton();
    if (granted) loadGoogleTag();
  }

  function button(label, primary, callback) {
    var el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.style.cssText = 'border:0;border-radius:10px;padding:11px 15px;font:600 14px/1.2 system-ui,sans-serif;cursor:pointer;' +
      (primary ? 'background:#facc15;color:#111827;' : 'background:#fff;color:#111827;border:1px solid #cbd5e1;');
    el.addEventListener('click', callback);
    return el;
  }

  function render() {
    var old = document.getElementById('gtk-cookie-consent');
    if (old) old.remove();
    var panel = document.createElement('section');
    panel.id = 'gtk-cookie-consent';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Cookie and privacy preferences');
    panel.style.cssText = 'position:fixed;z-index:100000;left:16px;right:16px;bottom:16px;max-width:760px;margin:0 auto;padding:18px;background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:16px;box-shadow:0 18px 55px rgba(15,23,42,.22);font:14px/1.55 system-ui,sans-serif;';
    var title = document.createElement('h2');
    title.textContent = choice ? 'Cookie preferences' : 'Your privacy choices';
    title.style.cssText = 'margin:0 0 6px;font-size:17px;font-weight:750;';
    var copy = document.createElement('p');
    copy.textContent = 'Essential storage keeps this website working. With your permission, Google Analytics and advertising cookies help us understand visits and measure advertising. Rejecting optional tracking will not affect your ability to use the website.';
    copy.style.cssText = 'margin:0 0 12px;color:#475569;';
    var privacy = document.createElement('a');
    privacy.href = '/privacy.html';
    privacy.textContent = 'Read our Privacy Policy';
    privacy.style.cssText = 'display:inline-block;margin:0 0 14px;color:#92400e;font-weight:650;text-decoration:underline;';
    var actions = document.createElement('div');
    actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:9px;align-items:center;';
    actions.appendChild(button('Accept all', true, function () { choose(true); }));
    actions.appendChild(button('Reject optional', false, function () { choose(false); }));
    if (choice) actions.appendChild(button('Close', false, function () {
      var node = document.getElementById('gtk-cookie-consent');
      if (node) node.remove();
    }));
    panel.appendChild(title);
    panel.appendChild(copy);
    panel.appendChild(privacy);
    panel.appendChild(actions);
    document.body.appendChild(panel);
  }

  function addSettingsButton() {
    if (document.getElementById('gtk-cookie-settings')) return;
    var el = document.createElement('button');
    el.id = 'gtk-cookie-settings';
    el.type = 'button';
    el.textContent = 'Cookie settings';
    el.style.cssText = 'position:fixed;z-index:99998;left:12px;bottom:12px;background:#fff;color:#334155;border:1px solid #cbd5e1;border-radius:999px;padding:7px 11px;font:600 12px system-ui,sans-serif;box-shadow:0 2px 10px rgba(15,23,42,.12);cursor:pointer;';
    el.addEventListener('click', function () { choice = readChoice(); render(); });
    document.body.appendChild(el);
  }

  function loadGoogleTag() {
    if (document.getElementById('gtk-google-tag')) return;
    var script = document.createElement('script');
    script.id = 'gtk-google-tag';
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=G-387L71HHYR';
    script.onload = function () {
      var consent = window.GTKTracking && typeof window.GTKTracking.getConsentState === 'function'
        ? window.GTKTracking.getConsentState()
        : readChoice();
      if (consent && consent.analytics_storage === 'granted' && typeof window.gtag === 'function') {
        window.gtag('event', 'page_view', {
          page_location: window.location.origin + window.location.pathname,
          page_path: window.location.pathname
        });
      }
    };
    document.head.appendChild(script);
  }

  function init() {
    choice = readChoice();
    if (!choice) render();
    else {
      addSettingsButton();
      if (choice.analytics_storage === 'granted' || choice.ad_storage === 'granted') loadGoogleTag();
    }
    window.GTKConsentManager = {
      initialized: true,
      open: function () { choice = readChoice(); render(); },
      getChoice: readChoice
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();