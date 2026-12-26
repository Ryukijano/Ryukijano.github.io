/**
 * A contact sheet of one drawing, to look at while making it.
 *
 *   node scripts/look.mjs quantum-walk            twelve moments, light stock
 *   node scripts/look.mjs quantum-walk --dark     the dark stock
 *   node scripts/look.mjs quantum-walk --small    as on the home page
 *   node scripts/look.mjs quantum-walk --at 3,4.5 these moments, full size
 *   node scripts/look.mjs quantum-walk --coin 60  with a knob turned
 *   --out <file.png>   where to put it (default /tmp/look/<id>.png)
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';
import { transform } from 'esbuild';
import sharp from 'sharp';
import { drawSvg } from './draw-svg.mjs';
import { proofAll } from './proof.mjs';

const [id, ...rest] = process.argv.slice(2);
const flags = {};
for (let k = 0; k < rest.length; k += 1) {
  const name = rest[k].slice(2);
  flags[name] = rest[k + 1] && !rest[k + 1].startsWith('--') ? rest[(k += 1)] : true;
}

const file = resolve(import.meta.dirname, '..', 'src', 'kinetic', 'scenes', `${id}.js`);
const scene = (await import(pathToFileURL(file))).default;
const stock = flags.dark ? 'dark' : 'light';
const small = Boolean(flags.small);
const knobs = Object.fromEntries((scene.knobs ?? []).map((knob) => [knob.id, flags[knob.id] === undefined ? knob.value : Number(flags[knob.id])]));
const times = flags.at ? String(flags.at).split(',').map(Number) : Array.from({ length: 12 }, (_, k) => (scene.seconds * (k + 0.5)) / 12);

const width = flags.at ? 1280 : small ? 320 : 640;
const across = Math.min(times.length, flags.at ? 1 : 3);
const gap = 12;
const tiles = times.map((t) =>
  new Resvg(drawSvg(scene, t, { stock, small, knobs }), { fitTo: { mode: 'width', value: width } }).render(),
);
const { height } = tiles[0];
const out = flags.out === undefined ? join('/tmp/look', `${id}.png`) : String(flags.out);
mkdirSync(dirname(out), { recursive: true });
await sharp({
  create: {
    width: across * (width + gap) + gap,
    height: Math.ceil(tiles.length / across) * (height + gap) + gap,
    channels: 3,
    background: stock === 'dark' ? '#1a2938' : '#fffdf7',
  },
})
  .composite(tiles.map((tile, k) => ({ input: tile.asPng(), left: gap + (k % across) * (width + gap), top: gap + Math.floor(k / across) * (height + gap) })))
  .png()
  .toFile(out);
console.log(`${out}: ${times.map((t) => `${t.toFixed(2)}s`).join(' ')}`);

// What a reader would trip over, and what the drawing costs them.
const { problems, marks, points } = proofAll(scene, { stock, knobs });
const { code } = await transform(readFileSync(file, 'utf8'), { minify: true });
const still = drawSvg(scene, scene.still, { stock, knobs });
console.log(
  `${(gzipSync(code, { level: 9 }).length / 1000).toFixed(1)} kB of script, ` +
    `${(gzipSync(still, { level: 9 }).length / 1000).toFixed(1)} kB still, ` +
    `at most ${marks} marks and ${points} points in a frame`,
);
for (const problem of problems) console.log(`  ✗ ${problem}`);
