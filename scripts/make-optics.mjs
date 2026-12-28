/**
 * Photographs the optics for their stills, each at the moment its program calls
 * `settle()`, through the same stage the page uses.
 *
 *   node scripts/make-optics.mjs [id ...]
 *
 * Needs a browser with WebGL2 (Playwright's will do, and draws in software). Run
 * it again after changing a program in src/optics or a print the water shows.
 * It prints what each one measures there, which is `reads` in src/data/optics.js.
 */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { createServer } from 'vite';
import { OPTICS } from '../src/data/optics.js';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = join(ROOT, 'public', 'assets', 'optics');
mkdirSync(OUT, { recursive: true });
const wanted = process.argv.slice(2);

const server = await createServer({ root: ROOT, server: { port: 5199, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
// An empty page of the site's own, so that the programs find its pictures.
await page.route('**/optics-bench', (route) => route.fulfill({ contentType: 'text/html', body: '<body></body>' }));
await page.goto('http://127.0.0.1:5199/optics-bench');

for (const id of wanted.length ? wanted : Object.keys(OPTICS)) {
  const { url, reads } = await page.evaluate(async (name) => {
    const [{ stage }, { create }] = await Promise.all([import('/src/optics/stage.js'), import(`/src/optics/${name}.js`)]);
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;inset:0;width:1600px;height:900px';
    document.body.replaceChildren(canvas);
    let said;
    const made = stage(canvas, create, { report: (now) => (said = now.text) });
    await made.ready;
    made.photograph();
    const png = canvas.toDataURL('image/png');
    made.destroy();
    return { url: png, reads: said };
  }, id);
  const { size } = await sharp(Buffer.from(url.split(',')[1], 'base64')).webp({ quality: 78, effort: 6 }).toFile(join(OUT, `${id}.webp`));
  console.log(`${id}  ${(size / 1000).toFixed(0)} kB  "${reads}"`);
}
await browser.close();
await server.close();
