import { resolve } from 'node:path';
import { sitemap } from './scripts/sitemap.mjs';
import { defineConfig } from 'vite';
import { markdownAlternates } from './scripts/markdown-alternates.mjs';

export default defineConfig(({ command }) => {
  const cspContent =
    command === 'serve'
      ? "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com; font-src 'self' data:; connect-src 'self' ws://127.0.0.1:* http://127.0.0.1:* https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.google.com; object-src 'none'; base-uri 'self'; form-action 'self'"
      : "default-src 'self'; script-src 'self' https://*.googletagmanager.com; style-src 'self'; img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com; font-src 'self' data:; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.google.com; object-src 'none'; base-uri 'self'; form-action 'self'";

  return {
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: false,
      watch: {
        ignored: ['**/.tmp-*', '**/docs/**'],
      },
    },
    preview: {
      host: '127.0.0.1',
      port: 4173,
      strictPort: false,
    },
    build: {
      target: 'es2022',
      sourcemap: false,
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: 550,
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          about: resolve(__dirname, 'about.html'),
          whatsNext: resolve(__dirname, 'whats-next.html'),
          privacy: resolve(__dirname, 'privacy.html'),
          terms: resolve(__dirname, 'terms.html'),
          pmOs: resolve(__dirname, 'pm-os.html'),
          writerOs: resolve(__dirname, 'writer-os.html'),
          publicOs: resolve(__dirname, 'public-os.html'),
          suite: resolve(__dirname, 'suite.html'),
          productDecisionTracking: resolve(__dirname, 'product-decision-tracking.html'),
          prdScopeTemplate: resolve(__dirname, 'prd-scope-template.html'),
          pricing: resolve(__dirname, 'pricing.html'),
          contact: resolve(__dirname, 'contact.html'),
          solutions: resolve(__dirname, 'solutions.html'),
          howItWorks: resolve(__dirname, 'how-it-works.html'),
        },
      },
    },
    plugins: [
      markdownAlternates(),
      {
        name: 'clarimeld-local-csp',
        transformIndexHtml(html) {
          return html.replace('__CSP_CONTENT__', cspContent);
        },
      },
      sitemap(__dirname),
    ],
  };
});
