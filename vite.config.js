import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { printStills } from './scripts/print-stills.mjs'

/**
 * The feed is fetched in parts, its words and what listens to the hand beside its page, and so is the
 * cat, its body and its plans beside what it does, so that each keeps to the budget for one.
 */
const PARTS = {
  'data/feed.js': 'feed',
  'data/others.js': 'others',
  'lib/wheel.js': 'hand',
  'lib/passing.js': 'hand',
  'cat/figure.js': 'cat-body',
  'cat/body.js': 'cat-body',
  'cat/plan.js': 'cat-plan',
  'cat/ledges.js': 'cat-plan',
  'cat/dream.js': 'cat-hand',
  'cat/hand.js': 'cat-hand',
  'cat/slip.js': 'cat-hand',
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), printStills()],
  base: '/', // For GitHub Pages user site (username.github.io)
  // Browsers have had modulepreload since 2023, and an older one only waits a little longer.
  build: {
    modulePreload: { polyfill: false },
    rollupOptions: { output: { manualChunks: (id) => PARTS[id.split('/src/').pop()] } },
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
