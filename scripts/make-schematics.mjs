/**
 * Renders the scenes in `schematics.mjs`. Each becomes a loop, a still for
 * reduced motion and, if it is on the home page, a heavier still without the
 * lettering, which would be too small to read there.
 *
 *   node scripts/make-schematics.mjs [name …]
 */
import { mkdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { scenes, sheet, W } from './schematics.mjs';

const OUT = process.env.SCHEMATICS_OUT || join(resolve(import.meta.dirname, '..'), 'public', 'assets', 'media');
const LIMIT = 700_000;

const draw = (scene, frame, width, options) => {
  const s = sheet(options);
  scene.draw(frame, s);
  return new Resvg(s.svg(), { fitTo: { mode: 'width', value: width } }).render().asPng();
};

mkdirSync(OUT, { recursive: true });
const wanted = process.argv.slice(2);
for (const scene of scenes) {
  if (wanted.length && !wanted.includes(scene.name)) continue;
  const file = (suffix) => join(OUT, `${scene.name}${suffix}`);
  if (scene.home) await sharp(draw(scene, scene.still, 960, { heavy: 1.7, quiet: true, shift: scene.home })).webp({ quality: 88 }).toFile(file('-home.webp'));
  if (!scene.frames) continue;
  const frames = Array.from({ length: scene.frames }, (_, i) => draw(scene, i, 2 * W));
  const { size } = await sharp(frames, { join: { animated: true } })
    .gif({ loop: 0, delay: frames.map((_, i) => (i === scene.still ? scene.hold : scene.tick)), colours: 16, dither: 0, effort: 10 })
    .toFile(file('.gif'));
  if (size > LIMIT) throw new Error(`${scene.name}.gif is ${size} bytes`);
  await sharp(frames[scene.still]).webp({ quality: 88 }).toFile(file('-poster.webp'));
  console.log(`${scene.name}  ${frames.length} frames  ${(size / 1000).toFixed(0)} kB, still ${(statSync(file('-poster.webp')).size / 1000).toFixed(0)} kB`);
}
