/**
 * The picture a link to /music carries when somebody shares it, 1200 by 630: eight of its pictures in the order
 * of the day, each of which melts into the next.
 *
 *   node scripts/make-music-card.mjs
 */
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { PRINTS, printSrc } from '../src/data/prints.js';

const PUBLIC = join(resolve(import.meta.dirname, '..'), 'public');
const OUT = process.env.OUT ?? join(PUBLIC, 'assets', 'images', 'og-music.jpg');
const [W, H] = [1200, 630];
const NAMES = ['dusk', 'torii', 'moon', 'pine', 'isoline', 'blossom', 'cove', 'tower'];
const STEP = W / NAMES.length;
/** How far each reaches over its neighbour, from nothing to all of it. */
const OVER = 70;

const wide = Math.round(STEP + OVER);
const veil = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${H}"><linearGradient id="g"><stop stop-opacity="0"/><stop offset="${OVER / wide}"/></linearGradient><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
);
const strips = await Promise.all(
  NAMES.map(async (name, k) => {
    const { w, h, focus } = PRINTS[name];
    const scale = Math.max(wide / w, H / h);
    const [sw, sh] = [Math.ceil(w * scale), Math.ceil(h * scale)];
    const strip = sharp(join(PUBLIC, printSrc(name)))
      .resize(sw, sh, { kernel: 'lanczos3' })
      .extract({ left: Math.floor((sw - wide) / 2), top: Math.round((sh - H) * focus), width: wide, height: H })
      .ensureAlpha();
    const input = await (k ? strip.composite([{ input: veil, blend: 'dest-in' }]) : strip).png().toBuffer();
    // The first is as wide as the rest and begins at the edge.
    return { input, left: Math.round(k * STEP - (k ? OVER : 0)), top: 0 };
  }),
);
const { size } = await sharp({ create: { width: W, height: H, channels: 3, background: '#0b0a10' } })
  .composite(strips)
  .jpeg({ quality: 84, mozjpeg: true })
  .toFile(OUT);
console.log(`${OUT}  ${(size / 1000).toFixed(0)} kB`);
