import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Relative base so the same build works on localhost and under a GitHub Pages sub-path.
export default defineConfig({
  base: './',
  server: { host: true },
  preview: { host: true },
  // The whole app is one cached bundle for offline use; 500 kB is fine here.
  build: { chunkSizeWarningLimit: 800 },
  plugins: [
    react(),
    {
      // A stylesheet in the head holds back the first paint. After the loader, it can't.
      name: 'styles-after-loader',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          const links = html.match(/ *<link rel="stylesheet"[^>]*>\n?/g) ?? [];
          return links.reduce((h, l) => h.replace(l, ''), html).replace('    <div id="root">', () => `${links.join('')}    <div id="root">`);
        },
      },
    },
    VitePWA({
      registerType: 'autoUpdate',
      // Deferred, so it doesn't hold back the loader.
      injectRegister: 'script-defer',
      includeAssets: ['favicon.ico', 'logo.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'ExpenseExpress',
        short_name: 'ExpenseExpress',
        description: 'Trip expense tracker: budgets, wallets, and every rupee by day.',
        lang: 'en-IN',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#2743e8',
        theme_color: '#f1f1ee',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // iOS fetches its launch picture itself, once, when the app is added.
        globIgnores: ['launch/**'],
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
      },
    }),
  ],
});
