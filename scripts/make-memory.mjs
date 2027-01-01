/**
 * Lays the prints that the memory on /playground holds on one sheet, six by six, in the
 * order of src/data/memory.js.
 *
 *   node scripts/make-memory.mjs
 *
 * Each is cut as `object-fit: cover` cuts it in the same frame, so the print itself
 * can take over from its place on the sheet without a jump. A cell of the memory is
 * nine pixels wide.
 */
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { ACROSS, HELD, PIECE, SHEET } from '../src/data/memory.js';
import { PRINTS } from '../src/data/prints.js';
import { crop } from '../src/lib/ink.js';

const PUBLIC = resolve(import.meta.dirname, '..', 'public');
const { w: width, h: height } = PIECE;
const ids = Object.keys(HELD);

const pieces = await Promise.all(
  ids.map(async (id, n) => {
    const { w, h } = PRINTS[id];
    const [sx, sy, x, y] = crop(PRINTS[id], width, height);
    const input = await sharp(join(PUBLIC, 'assets', 'prints', `${id}.webp`))
      .extract({ left: Math.round(x * w), top: Math.round(y * h), width: Math.floor(sx * w), height: Math.floor(sy * h) })
      .resize(width, height, { fit: 'fill' })
      .toBuffer();
    return { input, left: (n % ACROSS) * width, top: Math.floor(n / ACROSS) * height };
  }),
);

const { size } = await sharp({ create: { width: ACROSS * width, height: Math.ceil(ids.length / ACROSS) * height, channels: 3, background: '#000' } })
  .composite(pieces)
  .webp({ quality: 66, effort: 6 })
  .toFile(join(PUBLIC, SHEET));
console.log(`${ids.length} prints, ${(size / 1000).toFixed(0)} kB`);
