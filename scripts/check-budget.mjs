/**
 * Fails the build on bloat, and on anything shipping that nothing references.
 *
 * The second check is the one that matters: dist/ was 59.7 MB against 3.6 MB
 * of referenced assets, because Vite copies public/ verbatim and the
 * pre-React site was still sitting in it. Unreferenced files now live in
 * media/, and this is what keeps that boundary from quietly eroding.
 *
 * Budgets are on gzip, not raw, because gzip is what crosses the wire.
 */
import { gzipSync } from 'node:zlib';
import { SHEET } from '../src/data/memory.js';
import { BUILT } from '../src/lib/list.js';
import { SHOWN } from '../src/optics/water.js';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');

const BUDGETS = {
  js: 100_000, // gzip, what every page loads. 99.8 kB today; React is ~60 kB of it.
  chunk: 5_000, // gzip, for each script fetched on demand: a page, a drawing, a shader.
  css: 10_500, // gzip. 10.1 kB today, 0.6 kB of it other people's work in the feed.
  front: 32_000, // gzip, the front page's own script. Nothing else of the site's is on it.
  frontCss: 3_000, // gzip, and its own sheet.
  music: 9_500, // gzip, the page at /music: its own script, and the track with what plays it.
  musicCss: 1_500, // gzip
  xray: 29_000, // gzip, the robot on the Xraybot page: 3D, its network and all that is inside it, fetched as it comes into view.
  xrayCss: 1_000, // gzip, and its words' own sheet.
  still: 20_000, // gzip, for each printed still of a drawing.
  singleAsset: 2_000_000, // no single deployed file over 2 MB
};

/** Files that are meant to be there without any page linking them. */
const ALLOWED_UNREFERENCED = new Set([
  '404.html',
  'sitemap.xml',
  'robots.txt',
  'index.html',
]);

const walk = (dir) =>
  readdirSync(dir).flatMap((e) => {
    const p = join(dir, e);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const files = walk(DIST);
const failures = [];
const gz = (f) => gzipSync(readFileSync(f), { level: 9 }).length;
const kb = (n) => `${(n / 1000).toFixed(1)} kB`;

// --- bundle budgets ---
const [front, music, home] = ['index.html', 'music.html', 'home.html'].map((page) => readFileSync(join(DIST, page), 'utf8'));
const scripts = files.filter((f) => f.endsWith('.js'));
const sheets = files.filter((f) => f.endsWith('.css'));
const named = (page, list) => list.filter((f) => page.includes(relative(DIST, f)));
const upFront = named(home, scripts);
const onFront = named(front, scripts);
const onMusic = named(music, scripts);
const xray = scripts.filter((f) => /\/figure-[\w-]+\.js$/.test(f));
const onXray = sheets.filter((f) => /\/XRay-[\w-]+\.css$/.test(f));
const ownSheets = [...named(front, sheets), ...named(music, sheets), ...onXray];
for (const [name, bundles, budget] of [
  ['JS', upFront, BUDGETS.js],
  ['CSS', sheets.filter((f) => !ownSheets.includes(f)), BUDGETS.css],
  ['front page JS', onFront, BUDGETS.front],
  ['front page CSS', named(front, sheets), BUDGETS.frontCss],
  ['music page JS', onMusic, BUDGETS.music],
  ['music page CSS', named(music, sheets), BUDGETS.musicCss],
  ['X-ray robot', xray, BUDGETS.xray],
  ['X-ray robot CSS', onXray, BUDGETS.xrayCss],
]) {
  const total = bundles.reduce((sum, f) => sum + gz(f), 0);
  const label = `${name} ${kb(total)} gzip`;
  if (total > budget) failures.push(`${label} exceeds ${kb(budget)}`);
  else console.log(`  ok   ${label} (budget ${kb(budget)})`);
}

// A page fetches one or two of these at a time, so each has a budget and the
// number of them has none.
for (const [name, bundles, budget] of [
  ['scripts on demand', scripts.filter((f) => !upFront.includes(f) && !onFront.includes(f) && !xray.includes(f)), BUDGETS.chunk],
  ['drawing stills', files.filter((f) => f.endsWith('.svg') && f.includes('/drawings/')), BUDGETS.still],
]) {
  const sizes = bundles.map((f) => [gz(f), relative(DIST, f)]).sort(([a], [b]) => b - a);
  const over = sizes.filter(([size]) => size > budget);
  for (const [size, f] of over) failures.push(`${f} is ${kb(size)} gzip, over ${kb(budget)}`);
  if (!over.length) console.log(`  ok   ${sizes.length} ${name}, the largest ${kb(sizes[0][0])} gzip (budget ${kb(budget)} each)`);
}

// --- no single huge asset ---
for (const f of files) {
  const size = statSync(f).size;
  if (size > BUDGETS.singleAsset) {
    failures.push(`${relative(DIST, f)} is ${kb(size)}, over the ${kb(BUDGETS.singleAsset)} cap`);
  }
}

// --- nothing unreferenced ---
// References are followed transitively: HTML names the stylesheet, and the
// stylesheet names the fonts. Scanning only HTML would flag every self-hosted
// woff2 as an orphan.
const referenced = new Set();

const collect = (text) => {
  for (const m of text.matchAll(/(?:src|srcset|href|content)="([^"]+)"/gi)) {
    if (m[1].startsWith('/')) referenced.add(m[1].slice(1));
    else if (m[1].includes('ryukijano.github.io/')) {
      referenced.add(m[1].split('ryukijano.github.io/')[1]);
    }
  }
  // srcset candidates, and url() in CSS
  for (const m of text.matchAll(/(\/[^\s",)]+\.(?:webp|avif|jpe?g|png))\s+\d+w/g)) {
    referenced.add(m[1].slice(1));
  }
  // A print's animation goes by the name of its mask (src/data/prints.js).
  for (const m of text.matchAll(/\/(assets\/prints\/[a-z]+)-motion\.png/g)) {
    referenced.add(`${m[1]}.webm`).add(`${m[1]}.mp4`).add(`${m[1]}-small.webp`);
  }
  // The Kanagawa plate names its own (src/data/plate.js).
  for (const m of text.matchAll(/data-loop="\/([^"]+)"/g)) {
    referenced.add(`${m[1]}.webm`).add(`${m[1]}.mp4`).add(`${m[1]}-small.webp`);
  }
  for (const m of text.matchAll(/url\(\s*['"]?(\/[^'")]+)['"]?\s*\)/g)) {
    referenced.add(m[1].slice(1));
  }
};

for (const f of files) {
  if (f.endsWith('.html') || f.endsWith('.css')) collect(readFileSync(f, 'utf8'));
}

// A chunk loaded with import() is named only by the script that loads it, which
// may itself have been loaded that way.
const read = new Set(upFront);
for (const f of read) {
  for (const m of readFileSync(f, 'utf8').matchAll(/[\w./-]+\.js\b/g)) {
    const named = `assets/${m[0].split('/').pop()}`;
    referenced.add(named);
    if (scripts.includes(join(DIST, named))) read.add(join(DIST, named));
  }
}

// The pool fetches its prints by name.
for (const [print] of SHOWN.flat()) referenced.add(`assets/prints/${print}.webp`);
// And the memory fetches the one sheet that holds all of its own.
referenced.add(SHEET.slice(1));
// The feed asks for its list of other people's work by name too.
referenced.add(BUILT.slice(1));

const orphans = files
  .map((f) => relative(DIST, f))
  .filter((r) => !referenced.has(r) && !ALLOWED_UNREFERENCED.has(r))
  // every prerendered route file is reachable by URL, not by a link from
  // another page, so treat the manifest's own output as referenced
  .filter((r) => !r.endsWith('.html'));

if (orphans.length) {
  failures.push(
    `${orphans.length} unreferenced file(s) in dist/ — move them to media/ or link them:\n` +
      orphans.map((r) => `        ${r} (${kb(statSync(join(DIST, r)).size)})`).join('\n'),
  );
} else {
  console.log(`  ok   every one of ${files.length} deployed files is referenced or a route`);
}

const total = files.reduce((s, f) => s + statSync(f).size, 0);
console.log(`  ok   dist/ is ${(total / 1e6).toFixed(1)} MB across ${files.length} files`);

if (failures.length) {
  console.error('\nbudget check failed:\n' + failures.map((f) => `  ✗ ${f}`).join('\n'));
  process.exit(1);
}
