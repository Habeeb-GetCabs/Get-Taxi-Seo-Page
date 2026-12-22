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
        return html.replace('</head>', `${config}\n</head>`);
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
