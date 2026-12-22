import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

// Get all HTML files in root directory for multi-page build
function getHtmlEntries() {
  const root = process.cwd();
  const entries: Record<string, string> = {};
  
  const files = fs.readdirSync(root);
  for (const file of files) {
    if (file.endsWith('.html') && file !== 'admin-security.html') {
      const name = file.replace(/\.html$/, '');
      entries[name] = path.resolve(root, file);
    }
  }
  return entries;
}

export default defineConfig(() => {
  const securityApiBaseUrl = (process.env.VITE_SECURITY_API_BASE_URL || '').replace(/\/+$/, '');
  return {
    base: './',
    plugins: [{
      name: 'security-api-runtime-config',
      transformIndexHtml(html) {
        const encodedBaseUrl = JSON.stringify(securityApiBaseUrl).replace(/</g, '\\u003c');
        const config = `<script>window.GTK_SECURITY_API_BASE_URL = ${encodedBaseUrl};</script>`;
        const consentBootstrap = [
          "gtag('js', new Date());",
          "(function(){",
          "  var defaults = {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',functionality_storage:'granted',security_storage:'granted'};",
          "  try { var saved = JSON.parse(localStorage.getItem('gtk_consent') || 'null');",
          "    if (saved && saved.consent_version === 2) ['analytics_storage','ad_storage','ad_user_data','ad_personalization'].forEach(function(key){ if(saved[key] === 'granted' || saved[key] === 'denied') defaults[key] = saved[key]; });",
          "  } catch (_error) {}",
          "  gtag('consent', 'default', defaults);",
          "})();"
        ].join('\n');
        const googleTagGated = html
          .replace(/<script async src="https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-387L71HHYR"><\/script>\s*/i, '')
          .replace("gtag('config', 'G-387L71HHYR');", "gtag('config', 'G-387L71HHYR', { send_page_view: false });")
          .replace("gtag('config', 'AW-17918498714');", "gtag('config', 'AW-17918498714', { send_page_view: false });")
          .replace("gtag('config', 'GT-5NR4LTD2');", "gtag('config', 'GT-5NR4LTD2', { send_page_view: false });");
        const consentReady = googleTagGated.replace("gtag('js', new Date());", consentBootstrap);
        const withConsentScript = consentReady.includes('/js/conversion-tracking.js') && !consentReady.includes('/js/consent-manager.js')
          ? consentReady.replace('</head>', '<script src="/js/consent-manager.js" defer></script>\n</head>')
          : consentReady;
        return withConsentScript.replace('</head>', `${config}\n</head>`);
      },
    }],
    build: {
      rollupOptions: {
        input: getHtmlEntries(),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
