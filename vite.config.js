import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { printStills } from './scripts/print-stills.mjs'

/** The feed is fetched in parts, its words, what listens to the hand and the top of a card beside its page, so that each keeps to the budget for one. */
const PARTS = { 'data/feed.js': 'feed', 'data/others.js': 'others', 'lib/wheel.js': 'wheel', 'lib/passing.js': 'hand', 'lib/music.js': 'hand', 'components/Bar.jsx': 'hand' };

/** In development, / is the front page and /music the music's, as they are once built. */
const frontFirst = () => ({
  name: 'front-first',
  configureServer(dev) {
    dev.middlewares.use((req, res, next) => {
      req.url = req.url.replace(/^\/(?=$|[?#])/, '/front.html').replace(/^\/music(?=$|[?#])/, '/music.html');
      next();
    });
  },
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), printStills(), frontFirst()],
  base: '/', // For GitHub Pages user site (username.github.io)
  // Browsers have had modulepreload since 2023, and an older one only waits a little longer.
  build: {
    modulePreload: { polyfill: false },
    // The front page and the music are pages of their own, each with a script of its own. The build of the server names its one entry itself.
    // Only what is named goes into a part. Rollup would put React in with it.
    rollupOptions: { input: { app: 'index.html', front: 'front.html', music: 'music.html' }, output: { onlyExplicitManualChunks: true, manualChunks: (id) => PARTS[id.split('/src/').pop()] } },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
  },

  test: {
    // Node only. tests/browser/* are Playwright specs, driven by
    // playwright.config.js — vitest must not try to collect them.
    environment: 'node',
    include: ['tests/*.test.js'],
    exclude: ['tests/browser/**', 'node_modules/**', 'dist/**'],
  },
})
