// @vitest-environment node
/**
 * What leaves the site with its words printed on it: the studio's four sheets,
 * the films made on them, and the link cards. Nobody proofreads those one by
 * one, so this does: that the site's faces have every letter, and that on every
 * sheet, at every step, the lettering keeps to its own part of the paper.
 */
import { createRequire } from 'node:module';
import { beforeAll, describe, expect, it } from 'vitest';
import { letter } from '../scripts/lettering.mjs';
import { CARDS } from '../scripts/print-cards.mjs';
import { DRAWINGS } from '../src/data/drawings.js';
import { H, W } from '../src/kinetic/geometry.js';
import { FORMATS, printPlate } from '../src/kinetic/plate.js';
import { makeSheet } from '../src/kinetic/sheet.js';

const drawings = await Promise.all(
  Object.entries(DRAWINGS).map(async ([id, words]) => ({ id, words, scene: (await import(`../src/kinetic/scenes/${id}.js`)).default })),
);
const address = (id) => `ryukijano.github.io/studio/${id}`;

const name = { face: 'serif', weight: 600, italic: false, size: 60 };
const prose = { face: 'serif', weight: 400, italic: false, size: 33 };
const small = { face: 'sans', weight: 400, italic: true, size: 21 };
const plain = { face: 'sans', weight: 400, italic: false, size: 22 };
/** Every string on a plate or a card, with the cut it is set in. */
const lettering = [
  ...drawings.flatMap(({ id, words, scene }) => [
    [words.name, name],
    [words.caption, prose],
    [words.scope, small],
    [address(id), plain],
    ...scene.beats.map(({ say }) => [say, prose]),
  ]),
  ...Object.entries(CARDS).flatMap(([path, { title }]) => [...(title ? [[title, name]] : []), [`ryukijano.github.io${path}`, plain]]),
  ['Gyanateet Dutta', name],
  ['G', name],
];

describe('the lettering', () => {
  it('has every letter it needs, for each word on a plate or a card', () => {
    const missing = lettering.flatMap(([string, style]) => {
      try {
        // An empty outline would be a gap where a letter should be.
        const { width, glyphs } = letter(string, style);
        const drawn = glyphs.filter(({ d }) => d).length;
        return width > 0 && drawn >= string.replaceAll(' ', '').length * 0.8 ? [] : [`“${string}” comes out blank`];
      } catch (error) {
        return [error.message];
      }
    });
    expect(missing).toEqual([]);
    expect(() => letter('π', prose)).toThrow('has no π');
  });

  it('has them in the files the page loads as well, not only in the two cuts made for the build', () => {
    // The upright serif is one variable file on the site. The build letters from
    // 400 and 600 cut out of it, so a letter could be in one and not the other.
    const { openSync } = createRequire(import.meta.url)('fontkit');
    const files = { serif: 'source-serif-4-upright-var', sans: 'ibm-plex-sans-400', 'sans italic': 'ibm-plex-sans-italic-400' };
    for (const [cut, file] of Object.entries(files)) {
      const font = openSync(new URL(`../public/fonts/${file}.woff2`, import.meta.url).pathname);
      const strings = lettering.filter(([, { face, italic }]) => `${face}${italic ? ' italic' : ''}` === cut).map(([string]) => string);
      expect(strings.length, cut).toBeGreaterThan(0);
      const absent = [...new Set(strings.join(''))].filter((c) => !font.hasGlyphForCodePoint(c.codePointAt(0)));
      expect(absent, file).toEqual([]);
    }
  });
});

/**
 * How wide a line is set. Fitting every paragraph asks this some 300,000 times,
 * so a line is added up from its words and the gaps between them, each measured
 * once. `ink` holds the sum to the line itself.
 */
const measured = new Map();
const once = (string, { face, weight, italic }) => {
  const key = `${face} ${weight} ${italic} ${string}`;
  if (!measured.has(key)) measured.set(key, letter(string, { face, weight, italic, size: 1 }).width);
  return measured.get(key);
};
const measure = (string, style) => {
  const words = string.split(' ');
  const gap = (a, b) => once(`${a} ${b}`, style) - once(a, style) - once(b, style);
  return style.size * words.reduce((sum, word, k) => sum + once(word, style) + (k ? gap(words[k - 1].at(-1), word[0]) : 0), 0);
};

/** The box round the ink of a line at (0, 0) and one unit tall. */
const inked = new Map();
function ink(string, style) {
  const key = `${style.face} ${style.weight} ${style.italic} ${string}`;
  if (!inked.has(key)) {
    const { width, glyphs } = letter(string, { ...style, size: 1 });
    if (Math.abs(width - measure(string, { ...style, size: 1 })) > 1e-6) throw new Error(`“${string}” is not as wide as its words`);
    const [xs, ys] = [[], []];
    for (const { d, scale, dx } of glyphs) {
      const numbers = (d.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
      numbers.forEach((v, k) => (k % 2 ? ys.push(-v * scale) : xs.push(dx + v * scale)));
    }
    inked.set(key, { width, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) });
  }
  return inked.get(key);
}

/**
 * One plate, read instead of printed: its lines of lettering, and where the
 * figure went. The build's cut of the serif sets a step or a caption 2 to 7%
 * wider than a browser does at the same size, so what fits here fits there.
 */
function read({ id, words, scene }, format, t) {
  const lines = [];
  let figure = null;
  const surface = {
    path() {},
    open: ({ at: [x, y], scale }) => (figure = { x0: x, y0: y, x1: x + W * scale, y1: y + H * scale }),
    close() {},
    measure,
    text(string, x, y, style) {
      const { width, ...box } = ink(string, style);
      const left = x - { start: 0, middle: width / 2, end: width }[style.anchor] * style.size;
      const at = { x0: left + box.x0 * style.size, x1: left + box.x1 * style.size, y0: y + box.y0 * style.size, y1: y + box.y1 * style.size };
      lines.push({ string, x, y, cut: `${style.face} ${style.weight} ${style.italic} ${style.size}`, size: style.size, ...at });
    },
  };
  // The drawing itself stays out of it: kinetic.test.js reads its own lettering.
  printPlate(makeSheet(surface, 'light'), { scene: { ...scene, draw() {} }, t, data: {}, knobs: {} }, { format, words, address: address(id) });
  return { lines, figure };
}

const apart = (a, b) => Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1);

describe.each(Object.keys(FORMATS))('the %s sheet', (format) => {
  const { size: [wide, tall], caption, say: [margin] } = FORMATS[format];
  /** Every drawing at every step, since the step is the one paragraph that changes. */
  let plates;
  beforeAll(() => {
    plates = drawings.flatMap((drawing) => drawing.scene.beats.map(({ at, say }) => ({ ...drawing, at, say, ...read(drawing, format, at) })));
  }, 60_000);
  const all = (check) => plates.flatMap((plate) => check(plate).map((problem) => `${plate.id} at ${plate.at} s: ${problem}`));

  it('prints the name, the step, the scope, the address and the signature, whole', () => {
    expect(all(({ id, words, say, lines }) => {
      const printed = lines.map(({ string }) => string).join(' ');
      return [words.name, say, ...(caption ? [words.caption] : []), words.scope, address(id), 'Gyanateet Dutta G'].filter((text) => !printed.includes(text)).map((text) => `no “${text}”`);
    })).toEqual([]);
  });

  it('keeps every line on the paper, inside the margins', () => {
    // An italic leans out a little, and so does a round letter: a twelfth of its
    // size. The foot of the sheet has half a margin.
    expect(all(({ lines }) => lines
      .filter(({ x0, x1, y0, y1, size }) => x0 < margin - size / 12 || x1 > wide - margin + size / 12 || y0 < margin / 2 || y1 > tall - margin / 2)
      .map(({ string }) => `“${string}” runs off`))).toEqual([]);
  });

  it('sets no line on another, on the figure or on the rule', () => {
    expect(all(({ lines, figure }) => {
      // The rule under the figure, with the pin that rides on it.
      const rule = { x0: 0, x1: figure.x1, y0: figure.y1, y1: figure.y1 + 34 + 10 };
      return lines.flatMap((line, k) => [
        ...lines.slice(k + 1).filter((other) => apart(line, other) < 1).map(({ string }) => `“${line.string}” touches “${string}”`),
        ...(apart(line, figure) < 10 ? [`“${line.string}” touches the figure`] : []),
        ...(apart(line, rule) < 10 ? [`“${line.string}” touches the rule`] : []),
      ]);
    })).toEqual([]);
  });

  it('leaves more room between two paragraphs than between two lines of one', () => {
    // A title as close under a step as the step's own lines are to each other
    // reads as its last line. In these faces a line of size 1 is 1 tall: 0.75
    // above its baseline and 0.25 below.
    expect(all(({ lines }) => {
      const blocks = [];
      for (const line of lines) {
        const block = blocks.at(-1);
        if (block?.[0].cut === line.cut && block[0].x === line.x) block.push(line);
        else blocks.push([line]);
      }
      const inside = (block) => (block.length > 1 ? block[1].y - block[0].y - block[0].size : 0);
      return blocks.flatMap((upper) => blocks
        .filter((lower) => lower[0].y > upper.at(-1).y && Math.min(lower[0].x1, upper.at(-1).x1) > Math.max(lower[0].x0, upper.at(-1).x0))
        .filter((lower) => {
          const between = lower[0].y - 0.75 * lower[0].size - (upper.at(-1).y + 0.25 * upper[0].size);
          return between < Math.max(inside(upper), inside(lower)) - 0.5;
        })
        .map((lower) => `“${lower[0].string}” crowds “${upper.at(-1).string}”`));
    })).toEqual([]);
  });
});
