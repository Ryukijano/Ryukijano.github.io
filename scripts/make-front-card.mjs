/**
 * The picture a link to the front page carries when somebody shares it: the
 * page itself, 1200 by 630, just as one arm hands a thing to the other.
 *
 *   node scripts/make-front-card.mjs [which of the seven, from 0] [seconds after it is chosen]
 *
 * Needs a browser with WebGL2 (Playwright's will do, and draws in software).
 * Run it again after changing how the page looks.
 */
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { createServer } from 'vite';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = process.env.OUT ?? join(ROOT, 'public', 'assets', 'images', 'og-front.jpg');
const [which, when] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? 0.66)];

const server = await createServer({ root: ROOT, server: { port: 5198, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, colorScheme: 'light' });
// Time passes only when it is told to.
await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
await page.route('**/*', (route) => (route.request().isNavigationRequest() && new URL(route.request().url()).pathname !== '/' ? route.fulfill({ status: 204, body: '' }) : route.continue()));
await page.goto('http://127.0.0.1:5198/');
await page.waitForFunction(() => window.stage?.scene && document.documentElement.classList.contains('drawn'));
await page.evaluate(([j, t]) => {
  const { stage } = window;
  const pass = (s) => { for (let k = 0; k < s * 60; k += 1) stage.tick(1 / 60); };
  pass(2.5);
  stage.point(stage.things[j]);
  pass(0.8);
  stage.bring(stage.things[j], stage.things[j].a.href);
  pass(t);
  stage.draw();
}, [which, when]);
const png = await page.screenshot({ style: '.hint { visibility: hidden }', animations: 'disabled' });
await browser.close();
await server.close();
const { size } = await sharp(png).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(OUT);
console.log(`${OUT}  ${(size / 1000).toFixed(0)} kB`);
