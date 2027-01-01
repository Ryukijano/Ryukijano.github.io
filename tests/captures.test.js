// @vitest-environment node
/**
 * The figures that were recorded rather than drawn: photographs, charts and
 * loops. Every loop loops and starts moving at once, only what a project or a
 * card of the feed shows is shipped, and the pictures the drawings replaced stay retired.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { OTHERS } from '../src/data/others.js';
import { allProjects, findProject, projectFigures } from '../src/data/portfolio.js';

const ROOT = new URL('../', import.meta.url).pathname;
const MEDIA = join(ROOT, 'public/assets/media');
const CAP_CS = 30;

const walk = (dir) =>
  readdirSync(dir).flatMap((e) => {
    const p = join(dir, e);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const clips = OTHERS.flatMap(({ clip }) => clip ?? []);
const captures = [...allProjects().flatMap(projectFigures).filter(({ kind }) => kind === 'image'), ...clips];

function parseGif(buf) {
  const sig = buf.subarray(0, 6).toString('ascii');
  let i = 13;
  if (buf[10] & 0x80) i += 3 * (1 << ((buf[10] & 7) + 1));
  const delays = [];
  let loop = null;
  while (i < buf.length) {
    const b = buf[i];
    if (b === 0x3b) break;
    if (b === 0x21 && buf[i + 1] === 0xff) {
      const size = buf[i + 2];
      const app = buf.subarray(i + 3, i + 3 + size).toString('ascii');
      let p = i + 3 + size;
      const blocks = [];
      while (buf[p] !== 0) {
        const n = buf[p];
        blocks.push(buf.subarray(p + 1, p + 1 + n));
        p += 1 + n;
      }
      if (app.startsWith('NETSCAPE')) loop = Buffer.concat(blocks).readUInt16LE(1);
      i = p + 1;
    } else if (b === 0x21 && buf[i + 1] === 0xf9) {
      delays.push(buf.readUInt16LE(i + 4));
      i += 8;
    } else if (b === 0x21) {
      i += 2;
      while (buf[i] !== 0) i += 1 + buf[i];
      i += 1;
    } else if (b === 0x2c) {
      i += 9;
      const ip = buf[i];
      i += 1;
      if (ip & 0x80) i += 3 * (1 << ((ip & 7) + 1));
      i += 1;
      while (buf[i] !== 0) i += 1 + buf[i];
      i += 1;
    } else i += 1;
  }
  return { sig, frames: delays.length, delays, loop };
}

describe('recorded loops', () => {
  const files = readdirSync(MEDIA).filter((name) => name.endsWith('.gif'));

  it('every GIF has more than one frame and an infinite loop', () => {
    expect(files.length).toBeGreaterThan(0);
    const bad = [];
    for (const name of files) {
      const info = parseGif(readFileSync(join(MEDIA, name)));
      if (info.sig !== 'GIF89a' || info.frames < 2 || info.loop !== 0) {
        bad.push(`${name} sig=${info.sig} frames=${info.frames} loop=${info.loop}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('starts moving at once: no first frame is held, unless they all are', () => {
    // Two of these are a few pictures in turn rather than a clip, and each
    // picture stays up for a second or more. The first may stay no longer.
    const held = [];
    for (const name of files) {
      const [first, ...rest] = parseGif(readFileSync(join(MEDIA, name))).delays;
      if (first > CAP_CS && first > Math.max(...rest)) held.push(`${name} ${first * 10}ms`);
    }
    expect(held).toEqual([]);
  });

  it('a figure that moves as WebP loops the same way, and has a still', async () => {
    const moving = [];
    for (const figure of captures) {
      if (!figure.src.endsWith('.webp')) continue;
      const { pages = 1, loop, delay } = await sharp(join(MEDIA, figure.src.split('/').pop())).metadata();
      if (pages === 1) continue;
      moving.push(figure.src);
      expect(loop, figure.src).toBe(0);
      expect(delay[0], figure.src).toBeLessThanOrEqual(CAP_CS * 10);
      expect(figure.poster, figure.src).toBeTruthy();
    }
    expect(moving.sort()).toEqual(['/assets/media/esd-comparison.webp', '/assets/media/warpphysics-rollout.webp', ...clips.map(({ src }) => src)].sort());
  });
});

describe('what is shipped', () => {
  it('is what the projects and the feed show, and nothing else', () => {
    const shown = captures.flatMap(({ src, poster, phone }) => [src, poster, phone?.src]).filter(Boolean);
    expect(readdirSync(MEDIA).map((name) => `/assets/media/${name}`).sort()).toEqual([...new Set(shown)].sort());
  });

  it('leaves the pictures that the drawings replaced where they were put away', () => {
    // The old loops, posters and illustrations are kept as sources. A page that
    // asks for one gets a 404, and a copy in public/ is weight for nothing.
    const retired = readdirSync(join(ROOT, 'media/retired')).filter((name) => /\.\w+$/.test(name));
    expect(retired.length).toBeGreaterThan(50);
    const files = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'public'))];
    const back = files.filter((file) => retired.includes(file.split('/').pop()));
    expect(back.map((file) => file.slice(ROOT.length))).toEqual([]);

    const texts = [join(ROOT, 'index.html'), ...files.filter((file) => /\.(?:[cm]?jsx?|css|md|json|html|svg|txt|xml)$/.test(file))];
    const named = texts.flatMap((file) => {
      const text = readFileSync(file, 'utf8');
      // Whole names only: one drawing’s file may end in the name of another’s.
      return retired.filter((name) => new RegExp(`(?<![\\w-])${name.replaceAll('.', '\\.')}`).test(text)).map((name) => `${file.slice(ROOT.length)} -> ${name}`);
    });
    expect(named).toEqual([]);
  });
});

describe('a drawing beside a chart', () => {
  const article = (slug) => readFileSync(join(ROOT, `src/content/${slug}.md`), 'utf8');
  const figures = (slug) => projectFigures(findProject(slug));

  it('comes second, after the sentence that earns it', () => {
    for (const [slug, scene, sentence] of [
      ['cuda-blackwell-labs', 'cache-cliff', 'The 128 GB is LPDDR5X, not HBM'],
      ['quantumforge', 'crossover', 'On small circuits most of the time goes on overhead'],
    ]) {
      const [chart, drawing, ...rest] = figures(slug);
      expect(rest, slug).toEqual([]);
      expect(chart.kind, slug).toBe('image');
      expect(drawing.scene, slug).toBe(scene);
      const text = article(slug);
      expect(text, slug).toContain(sentence);
      expect(text.indexOf('<!-- figure 2 -->'), slug).toBeGreaterThan(text.indexOf(sentence));
    }
  });

  it('says what was measured, and what is only an illustration', () => {
    const scope = (slug, n) => figures(slug)[n - 1].scope;
    expect(scope('cuda-blackwell-labs', 2)).toMatch(/^My own microbenchmarks on one DGX Spark, mostly single runs/);
    expect(scope('cuda-blackwell-labs', 2)).toMatch(/The coast between readings is a guess/);
    expect(scope('quantumforge', 2)).toMatch(/One run on a local CPU/);
    expect(scope('b3tt3r-3d-reconstruction', 1)).toBe('An illustration.');
    expect(scope('quantum-buddies', 1)).toMatch(/^A banner/);
  });
});
