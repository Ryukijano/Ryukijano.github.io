/**
 * Cuts the deployed prints and their motion masks from redesign/source-images.
 *
 *   node scripts/make-prints.mjs [print ...]
 *
 * Each mask is drawn here as a few shapes on a 100 x 100 field, blurred, and
 * saved at 96 px wide. They add to the loops: green sways (leaves, grass), blue
 * breathes (moons, stars, screens), and black is left to the loop.
 */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { PRINTS } from '../src/data/prints.js';

const ROOT = resolve(import.meta.dirname, '..');
const SOURCE = join(ROOT, 'redesign', 'source-images');
const OUT = join(ROOT, 'public', 'assets', 'prints');
mkdirSync(OUT, { recursive: true });

const TRIM = 5;

const poly = (colour, points, opacity = 1) => `<polygon points="${points}" fill="${colour}" opacity="${opacity}"/>`;
const oval = (colour, cx, cy, rx, ry, opacity = 1) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${colour}" opacity="${opacity}"/>`;
const box = (colour, x, y, w, h, opacity = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${colour}" opacity="${opacity}"/>`;
const [G, B, K] = ['#0f0', '#00f', '#000'];

/** [source file, mask shapes, optional crop as top, bottom, left and right fractions, optional shade to lift: from, to and how deep there] */
const CUTS = {
  cove: ['1000492121.jpg', ''],
  pine: ['1000492230.jpg',
    oval(G, 46, 14, 32, 6) + oval(G, 30, 30, 34, 4) + oval(G, 72, 38, 24, 4) + poly(G, '0,84 20,86 40,97 0,97', 0.8) +
    oval(B, 63, 49, 5, 3)],
  shrine: ['1000492126.jpg', ''],
  cloud: ['1000492118.jpg', ''],
  isoline: ['1000420392.jpg',
    box(B, 0, 0, 100, 38) + box(B, 0, 38, 48, 24)],
  savanna: ['1000492117.jpg', ''],
  blossom: ['1000492116.jpg',
    poly(B, '30,0 100,0 100,14 40,12') +
    poly(G, '0,48 30,48 48,62 100,72 100,100 0,100', 0.8) + oval(K, 61, 59, 5, 4)],
  dusk: ['1000492120.jpg',
    oval(G, 88, 14, 14, 18) + oval(G, 10, 26, 16, 14) + oval(G, 92, 40, 10, 12) +
    oval(B, 66, 62, 24, 8), [0.55, 1]],
  palms: ['1000492122.jpg',
    [[32, 53], [50, 52], [76, 54], [58, 68], [20, 80], [62, 82], [38, 90], [78, 92]].map(([x, y]) => oval(G, x, y, 13, 6)).join('')],
  canopy: ['1000492125.jpg', box(G, 0, 0, 100, 100, 0.9) + poly(K, '24,42 42,44 58,40 66,60 62,100 28,100 34,66')],
  wires: ['1000492127.jpg',
    poly(G, '62,0 100,0 100,46 62,14', 0.8) + poly(G, '0,34 24,26 24,40 0,60', 0.7) + box(G, 0, 80, 40, 20, 0.7)],
  ridges: ['1000492129.jpg', ''],
  orbit: ['1000492130.jpg', box(B, 0, 0, 56, 62) + box(B, 0, 84, 100, 16)],
  rail: ['1000492198.jpg', box(B, 0, 0, 18, 48, 0.8)],
  signal: ['1000492199.jpg',
    box(B, 3, 8, 26, 27) + box(B, 50, 1, 20, 10) + box(B, 34, 18, 14, 14, 0.8) + box(B, 68, 14, 12, 10, 0.8) +
    box(B, 66, 74, 24, 11) + box(B, 30, 46, 30, 20, 0.8)],
  contact: ['1000492200.jpg',
    oval(G, 18, 10, 18, 8) + oval(G, 88, 38, 14, 8) + oval(G, 84, 60, 16, 12, 0.8) + oval(G, 78, 12, 20, 14, 0.7)],
  frames: ['1000492201.jpg', ''],
  paint: ['1000492202.jpg', ''],
  garden: ['1000492203.jpg',
    box(G, 0, 0, 56, 24, 0.7) + box(G, 0, 42, 100, 26, 0.6) + oval(G, 88, 86, 14, 14)],
  // Photographed on a wall, so the wall is cut away.
  shore: ['shore.png',
    box(B, 20, 13, 19, 8, 0.8) + box(B, 30, 34, 10, 22, 0.9) + box(B, 33, 72, 4, 6, 0.8), [33 / 893, 874 / 893, 18 / 673, 659 / 673]],
  moon: ['moon.jpg',
    oval(G, 8, 10, 22, 14) + oval(G, 6, 34, 18, 13) + oval(G, 12, 58, 20, 10) + oval(G, 8, 82, 22, 16) + oval(G, 64, 50, 18, 6) + oval(G, 93, 28, 9, 8)],
  agate: ['agate.jpg',
    poly(B, '62,0 100,0 100,100 78,100 60,78 46,56 40,32', 0.9)],
  reeds: ['reeds.jpg', box(G, 0, 0, 100, 100, 0.8)],
  torii: ['torii.jpg', oval(B, 35, 49, 4, 5)],
  meadow: ['meadow.jpg', box(G, 0, 53, 100, 47, 0.9) + oval(K, 44, 72, 17, 20) + box(K, 60, 57, 34, 38)],
  hall: ['hall.jpg', oval(B, 49, 48, 22, 17, 0.9)],
  harbour: ['harbour.jpg', box(G, 0, 0, 100, 100, 0.8)],
  tower: ['tower.jpg', box(G, 0, 80, 100, 20, 0.8) + box(G, 0, 66, 40, 8, 0.7) + oval(K, 68, 91, 6, 7)],
  tiles: ['tiles.jpg', box(B, 0, 0, 100, 100)],
  canal: ['canal.jpg', box(G, 0, 0, 100, 100)],
  crossing: ['crossing.jpg', box(B, 0, 70, 100, 30, 0.9)],
  offline: ['offline.jpg', box(G, 0, 46, 38, 22, 0.9) + box(G, 80, 48, 20, 30, 0.9) + box(G, 0, 84, 100, 16)],
  river: ['river.jpg',
    box(B, 0, 20, 34, 80, 0.8) + box(B, 66, 20, 34, 80, 0.8)],
  street: ['street.jpg', oval(B, 72, 38, 11, 24)],
  board: ['board.jpg', ''],
  // Cut above the controls it was photographed with, which also threw a shade up to 255.
  glitch: ['glitch.jpg', '', [0, 376 / 412], [255, 371, 0.27]],
  archive: ['archive.jpg', ''],
};

const asked = process.argv.slice(2);
for (const [id, { w, h }] of Object.entries(PRINTS)) {
  if (asked.length && !asked.includes(id)) continue;
  const [file, shapes, crop, shade] = CUTS[id];
  const source = sharp(join(SOURCE, file));
  const meta = await source.metadata();
  const [top, bottom, left, right] = crop ?? [0, 1];
  const [from, until] = [top, bottom].map((share) => Math.round(meta.height * share));
  const [start, end] = [left ?? 0, right ?? 1].map((share) => Math.round(meta.width * share));
  // A few pixels in from each side: several scans carry a dark border.
  const [wide, high] = [end - start - 2 * TRIM, until - from - 2 * TRIM];
  let still = source.extract({ left: start + TRIM, top: from + TRIM, width: wide, height: high });
  if (shade) {
    const [first, last, deep] = shade;
    const grey = Math.round(255 * deep);
    const lift =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${high}"><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${first - TRIM}" y2="${last - TRIM}">` +
      `<stop offset="0" stop-color="#000"/><stop offset="1" stop-color="rgb(${grey},${grey},${grey})"/></linearGradient><rect width="100%" height="100%" fill="url(#g)"/></svg>`;
    still = sharp(await still.composite([{ input: Buffer.from(lift), blend: 'colour-dodge' }]).png().toBuffer());
  }
  still = still.resize(w, h, { fit: 'fill' });
  const made = await still.webp({ quality: w * h > 9e5 ? 60 : 80, effort: 6 }).toFile(join(OUT, `${id}.webp`));

  const mw = 96;
  const mh = Math.round((mw * h) / w);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${mw}" height="${mh}" viewBox="0 0 100 100" preserveAspectRatio="none">` +
    `<rect width="100" height="100" fill="#000"/><g style="mix-blend-mode:screen">${shapes}</g></svg>`;
  await sharp(Buffer.from(svg)).removeAlpha().blur(2).png({ compressionLevel: 9 }).toFile(join(OUT, `${id}-motion.png`));
  console.log(`${id}  ${w}x${h}  ${(made.size / 1000).toFixed(0)} kB`);
}

/**
 * The footer's cat, cut out of its picture. The wall behind it changes shade
 * from frame to frame, which would show as a patch on a flat footer.
 */
async function cutCat() {
  // Whole, on its wall, for the pool.
  await sharp(join(SOURCE, '1000492231.jpg')).resize(500, 1000, { fit: 'fill' }).webp({ quality: 80, effort: 6 }).toFile(join(OUT, 'cat.webp'));
  const loop = join(ROOT, 'redesign', 'loops', 'dither_cat.webp');
  const { pages, delay } = await sharp(loop, { animated: true }).metadata();
  const [w, h, scale] = [180, 360, 2];
  const LEDGE = 236 * scale;
  const frames = [];
  for (let page = 0; page < pages; page += 1) {
    const { data, info } = await sharp(loop, { page })
      .removeAlpha()
      .resize(w * scale, h * scale, { kernel: 'cubic' })
      .raw()
      .toBuffer({ resolveWithObject: true });
    const out = Buffer.alloc(info.width * info.height * 4);
    const isCat = (x, y) => data[(y * info.width + x) * 3] > 105;
    for (let y = 0; y < info.height; y += 1) {
      for (let x = 0; x < info.width; x += 1) {
        const i = (y * info.width + x) * 3;
        const red = data[i];
        // Red alone separates cream fur from cobalt and black.
        let alpha = Math.min(1, Math.max(0, (red - 60) / 70));
        let ink = 1;
        if (alpha < 1 && y < LEDGE) {
          // Above the ledge the cat has a dark outline, two source pixels wide.
          let near = false;
          for (let dy = -3; dy <= 3 && !near; dy += 1) {
            for (let dx = -3; dx <= 3 && !near; dx += 1) {
              const [nx, ny] = [x + dx, y + dy];
              near = dx * dx + dy * dy <= 9 && nx >= 0 && ny >= 0 && nx < info.width && ny < info.height && isCat(nx, ny);
            }
          }
          if (near) {
            ink = alpha;
            alpha = 1;
          }
        }
        const o = (y * info.width + x) * 4;
        for (let c = 0; c < 3; c += 1) out[o + c] = Math.round(data[i + c] * ink);
        out[o + 3] = Math.round(alpha * 255);
      }
    }
    frames.push(await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer());
  }
  await sharp(frames[0]).webp({ quality: 80 }).toFile(join(OUT, 'cat-still.webp'));
  const made = await sharp(frames, { join: { animated: true } })
    .webp({ quality: 70, loop: 0, delay })
    .toFile(join(OUT, 'cat-loop.webp'));
  console.log(`cat  ${pages} frames  ${(made.size / 1000).toFixed(0)} kB`);
}

if (!asked.length || asked.includes('cat')) await cutCat();
