/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// BASE_PATH lets you deploy under a sub-path (e.g. GitHub Pages project sites):
//   BASE_PATH=/quadtricks-estimate/ npm run build
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // "prompt" lets the app show a "New version available" banner instead of
      // silently swapping code while someone is mid-estimate.
      registerType: 'prompt',
      injectRegister: false,
      // The web app manifest lives in public/manifest.json (edit it there).
      manifest: false,
      includeAssets: ['icons/*.png', 'icons/*.svg', 'favicon.svg', 'manifest.json'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,ttf,json,ico}'],
        // jsPDF's optional HTML/SVG renderers are never used by the app.
        globIgnores: ['**/html2canvas-*.js', '**/purify.es-*.js', '**/index.es-*.js'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/_/, /\/[^/?]+\.[^/]+$/],
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
  },
});
