/**
 * Photographs the robot of the Xraybot page for its stills: at rest, on both stocks, wide and for a phone.
 *
 *   node scripts/make-xray.mjs [http://localhost:5173]
 *
 * Needs a browser with WebGL2 (Playwright's will do, and draws in software). Run it again after changing anything in
 * src/xray. It prints what is measured there, which is `start` in src/xray/words.js.
 */
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { createServer } from 'vite';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = join(ROOT, 'public', 'assets', 'optics');
let [site] = process.argv.slice(2);
let server = null;
if (!site) {
  server = await createServer({ root: ROOT, server: { port: 5199, host: '127.0.0.1' }, logLevel: 'error' });
  await server.listen();
  site = 'http://127.0.0.1:5199';
}
const browser = await chromium.launch();
for (const [shape, width, height] of [['', 784, 490], ['-phone', 390, 487.5]]) {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 }, deviceScaleFactor: 2 });
  await page.route('**/xray-bench', (route) => route.fulfill({ contentType: 'text/html', body: '<body></body>' }));
  await page.goto(`${site}/xray-bench`);
  for (const stock of ['light', 'dark']) {
    const { url, reads } = await page.evaluate(async ({ size, dark }) => {
      const { create } = await import('/src/xray/figure.js');
      const canvas = document.createElement('canvas');
      canvas.style.cssText = `position:fixed;inset:0;width:${size[0]}px;height:${size[1]}px`;
      document.body.replaceChildren(canvas);
      let said;
      const figure = create(canvas, { dark, onReading({ past: { n, t, q }, clock, ...now }) {
        // Every other moment until the arm is there, and the last.
        const at = (k) => [...q[now.arm].slice(k * 7, k * 7 + 7)].map((v) => Math.round((v * 180) / Math.PI));
        const few = [...Array(n).keys()].filter((k) => k === n - 1 || (k % 2 === 0 && (!k || `${at(k)}` !== `${at(k - 2)}`)));
        said = { ...now, strip: few.map((k) => [t[k] - clock, ...at(k)]) };
      } });
      figure.draw();
      const png = canvas.toDataURL('image/png');
      figure.destroy();
      return { url: png, reads: said };
    }, { size: [width, height], dark: stock === 'dark' });
    const { size } = await sharp(Buffer.from(url.split(',')[1], 'base64')).webp({ quality: 80, effort: 6 }).toFile(join(OUT, `xray-${stock}${shape}.webp`));
    console.log(`xray-${stock}${shape}  ${(size / 1000).toFixed(0)} kB  ${stock === 'light' && !shape ? JSON.stringify(reads, (_, v) => (typeof v === 'number' ? Number(v.toFixed(2)) : v)) : ''}`);
  }
  await page.close();
}
await browser.close();
await server?.close();
