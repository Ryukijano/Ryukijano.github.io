import { H, W, between, box, clamp, distance, ease, hatch, lerp, move, random, ring } from '../geometry.js';

/**
 * What CatCon was for: give it the edges of a cat and it finds the picture in
 * noise. The dots here are no model's output. The tone is painted below by hand,
 * and the places of the dots are worked out from it as a stippler would: more of
 * them where it is darker, then each one eased to the middle of its own patch.
 */
const PRINT = box(24, 24, 592, 352);
const [MOON, R, GROUND] = [[412, 158], 122, 327];
const [CELL, WIDE, HIGH, COUNT, ROUNDS] = [2, 296, 176, 1900, 10];

/** A smooth line through a few points. */
const smooth = (p, n = 7) => [
  ...p.slice(1).flatMap((c, k) => {
    const [a, b, d] = [p[Math.max(0, k - 1)], p[k], p[Math.min(p.length - 1, k + 2)]];
    return Array.from({ length: n }, (_, j) => [0, 1].map((i) => {
      const t = j / n;
      return b[i] + (t * (c[i] - a[i] + t * (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i] + t * (3 * b[i] - a[i] - 3 * c[i] + d[i])))) / 2;
    }));
  }),
  p.at(-1),
];

const BODY = [
  [[356, 150], [346, 128], [349, 100], [345, 70], [351, 36]],
  [[351, 36], [369, 50], [386, 71]],
  [[386, 71], [410, 66], [434, 71]],
  [[434, 71], [451, 50], [469, 36]],
  [[469, 36], [475, 70], [471, 100], [474, 128], [464, 150], [450, 163], [460, 192], [462, 226], [455, 260], [449, 288], [450, 304], [462, 313], [467, 326]],
  [[467, 326], [288, 326]],
  [[288, 326], [264, 312], [250, 280], [253, 240], [274, 202], [308, 175], [338, 162], [356, 150]],
].flatMap((run) => smooth(run));
const TAIL = [
  [[256, 298], [232, 305], [207, 300], [189, 279], [183, 250], [191, 225], [207, 211]],
  [[207, 211], [210, 199], [198, 195]],
  [[198, 195], [175, 212], [161, 246], [165, 284], [188, 314], [222, 326], [256, 326], [282, 322]],
].flatMap((run) => smooth(run));
const INNER = [
  [[292, 262], [310, 234], [342, 228], [368, 250], [378, 284], [373, 306]],
  [[296, 318], [320, 306], [352, 304], [373, 311], [381, 326]],
  [[420, 326], [423, 296], [421, 264], [411, 238]],
  [[356, 150], [378, 165], [408, 171], [438, 167], [464, 150]],
  [[362, 90], [360, 72], [362, 56]],
  [[458, 90], [460, 72], [458, 56]],
  [[398, 151], [408, 149], [410, 142], [412, 149], [422, 151]],
  [[446, 326], [447, 316]],
  [[402, 326], [402, 317]],
].map((run) => smooth(run));
const EYES = [1, -1].map((d) => [[[-11, 127], [-15, 115], [-28, 107], [-42, 113]], [[-42, 113], [-35, 126], [-22, 131], [-11, 127]]].flatMap((run) => smooth(run.map(([x, y]) => [410 + d * x, y]))));
const NOSE = [[403, 134], [417, 134], [410, 142]];
const WHISKERS = [-1, 1].flatMap((d) => [[18, 141, 74, 130], [19, 146, 78, 144], [18, 151, 72, 158]].map(([a, b, c, e]) => [[410 + d * a, b], [410 + d * c, e]]));
/** Everywhere but the body, so that what is behind the cat stops at it. */
const BEHIND = [...box(0, 0, W, H), [0, 0], ...[...BODY, BODY[0]].reverse()];

function stipple() {
  // How dark the picture is, on a grid of small squares.
  const dark = new Float32Array(WIDE * HIGH);
  const cell = (x, y) => clamp(Math.floor((y - 24) / CELL), 0, HIGH - 1) * WIDE + clamp(Math.floor((x - 24) / CELL), 0, WIDE - 1);
  const paint = (shape, tone) => {
    for (const [[from, y], [to]] of hatch(shape, CELL, 0)) for (let x = from; x < to; x += CELL) dark[cell(x, y)] = tone(x, y);
  };
  const lit = (x, y, at, [rx, ry]) => Math.exp(-(((x - at[0]) / rx) ** 2) - ((y - at[1]) / ry) ** 2);
  // Every edge is kept clear, which is how the picture comes to fit the lines.
  const clear = (line, wide = 1.5) => line.slice(1).forEach((b, k) => {
    for (let far = 0; far < 1; far += 1 / distance(line[k], b)) {
      const [x, y] = between(line[k], b, far);
      for (const u of [-wide, 0, wide]) for (const v of [-wide, 0, wide]) dark[cell(x + u, y + v)] = 0;
    }
  });
  paint(box(24, 24, 592, 304), (x, y) => 0.05 + 0.42 * (1 - (y - 24) / 304) ** 1.6 * clamp((distance([x, y], MOON) - R) / 120));
  paint(ring(MOON, R + 2), () => 0);
  paint(box(24, 328, 592, 48), (x, y) => 0.1 + 0.85 * Math.exp(-(((x - 350) / 170) ** 2)) * (1 - (y - 328) / 56));
  clear([[24, GROUND], [616, GROUND]]);
  paint(TAIL, () => 1);
  clear(TAIL);
  paint(BODY, (x, y) => 1 - 0.42 * lit(x, y, [326, 256], [38, 26]) - 0.35 * lit(x, y, [440, 240], [14, 50]) - 0.3 * lit(x, y, [410, 88], [34, 14]));
  for (const line of [BODY, ...INNER]) clear(line);
  clear([...NOSE, NOSE[0]], 1);
  for (const eye of EYES) {
    paint(eye, () => 0);
    clear(eye, 1);
  }

  // Set the dots down in reading order, one each time enough ink is owed.
  const r = random(7);
  const all = dark.reduce((a, b) => a + b);
  const owed = dark.map((v) => (v * COUNT) / all);
  const dots = [];
  for (let c = 0; c < owed.length; c += 1) {
    const put = owed[c] > 0.3 + 0.4 * r() ? 1 : 0;
    if (put) dots.push([(c % WIDE) + 0.5, Math.floor(c / WIDE) + 0.5, dark[c]]);
    for (const [step, share] of [[1, 7], [WIDE - 1, 3], [WIDE, 5], [WIDE + 1, 1]]) owed[c + step] += ((owed[c] - put) * share) / 16;
  }
  // Lloyd's relaxation: every dot moves to the middle of the ink nearest to it.
  const near = new Float32Array(dark.length);
  const owner = new Int32Array(dark.length);
  for (let round = 0; round < ROUNDS; round += 1) {
    near.fill(100);
    owner.fill(-1);
    dots.forEach(([x, y], k) => {
      for (let j = Math.max(0, Math.floor(y - 9)); j < Math.min(HIGH, y + 9); j += 1) {
        for (let i = Math.max(0, Math.floor(x - 9)); i < Math.min(WIDE, x + 9); i += 1) {
          const far = (i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2;
          if (far < near[j * WIDE + i]) [near[j * WIDE + i], owner[j * WIDE + i]] = [far, k];
        }
      }
    });
    const sums = dots.map(() => [0, 0, 0, 0]);
    dark.forEach((v, c) => {
      if (!v || owner[c] < 0) return;
      const sum = sums[owner[c]];
      sum[0] += v;
      sum[1] += v * ((c % WIDE) + 0.5);
      sum[2] += v * (Math.floor(c / WIDE) + 0.5);
      sum[3] += 1;
    });
    sums.forEach(([v, x, y, n], k) => {
      if (n) dots[k] = [x / v, y / v, v / n];
    });
  }

  // Each dot starts from somewhere at random, and is paired off so that few cross the whole sheet.
  const ranked = (points, n) => points.sort((a, b) => a.at[1] - b.at[1]).flatMap((_, k) => (k % n ? [] : [points.slice(k, k + n).sort((a, b) => a.at[0] - b.at[0])])).flat();
  const ends = ranked(dots.map(([x, y, tone]) => ({ at: [x, y].map((v) => 24 + Math.round(v * CELL * 2) / 2), tone })), 80);
  const starts = ranked(dots.map(() => ({ at: [28 + 584 * r(), 28 + 344 * r()] })), 80);
  return ends.map(({ at, tone }, k) => ({ from: starts[k].at, to: at, r: tone < 0.4 ? 1 + 3 * tone : 2.1 + 1.6 * tone, wait: r(), turn: 2 * Math.PI * r() }));
}
let dots;

export default {
  id: 'edges-in',
  seconds: 15,
  still: 8.8,
  beats: [
    { at: 0, say: 'The edges go in first: the outline of a cat, and nothing else.' },
    { at: 3, say: 'Then noise: nearly two thousand dots of ink, scattered anywhere.' },
    { at: 4.6, say: 'Little by little the noise settles into a picture that fits the lines.' },
    { at: 11.4, say: 'Take the lines away, and the cat is still there.' },
  ],

  // The same dots every time, so they are worked out once.
  setup: () => (dots ??= stipple()),

  draw(s, t, data) {
    const back = move(t, 14, 1);
    const front = lerp(-40, 400, clamp((t - 4.6) / 6)); // how far down the sheet the noise has settled
    const done = (y) => ease(clamp((front - y + 60) / 110));

    s.group({ alpha: 1 - back }, () => {
      s.wash(box(24, 24, 592, 304), [[0, 24], s.mix('paper', 'muted', 0.62 * done(24))], [[0, Math.max(30, Math.min(328, front))], 'paper']);
      s.dot(MOON, R, 'paper');
      s.group({ clip: BEHIND }, () => s.fill(TAIL, 'paper'));
      s.fill(BODY, 'paper');
    });

    const lines = (stroke, p, alpha) => {
      s.group({ clip: BEHIND }, () => {
        s.line(ring(MOON, R, -Math.PI / 2, 1.5 * Math.PI, 90), { p: p(0), stroke, w: 1.6, alpha });
        s.line(TAIL, { p: p(2), stroke, w: 1.8, alpha });
      });
      s.line(PRINT.slice(0, 2).map(([x]) => [x, GROUND]), { p: p(0.6), stroke, w: 1.6, alpha });
      s.line(BODY, { p: p(1), close: true, stroke, w: 1.8, alpha });
      INNER.forEach((line, k) => s.line(line, { p: p(2 + k / 5), stroke, w: 1.6, alpha }));
      for (const eye of EYES) s.line(eye, { p: p(3.2), close: true, stroke, w: 1.6, alpha });
      s.line(NOSE, { p: p(3.4), close: true, stroke, w: 1.6, alpha });
      for (const line of WHISKERS) s.line(line, { p: p(3.6), stroke, w: 1.2, alpha });
    };
    if (t < 4 || back) lines('faint', () => 1, t < 4 ? 1 : back);
    const seen = done(150) * (1 - back);
    s.lines(WHISKERS, { w: 1.3, alpha: seen });

    const sizes = new Map();
    for (const { from, to, r, wait, turn } of data) {
      const settled = ease(clamp((front - to[1] + 70 - 40 * wait) / 120));
      const size = lerp(1.9, r, settled) * ease(clamp((t - 3 - wait) / 0.5));
      if (size < 0.1) continue;
      const loose = 7 * (1 - settled);
      const [x, y] = between(from, to, settled);
      const at = [x + loose * Math.cos(turn + 0.9 * t), y + loose * Math.sin(1.7 * turn + 0.7 * t)];
      const key = Math.round(size * 4) / 4;
      if (!sizes.has(key)) sizes.set(key, []);
      sizes.get(key).push([at, [at[0] + 0.01, at[1]]]);
    }
    for (const [size, pairs] of sizes) s.lines(pairs, { w: 2 * size, alpha: 1 - back });

    s.group({ clip: BODY }, () => s.lines(WHISKERS, { stroke: 'paper', w: 1.6, alpha: seen }));
    for (const eye of EYES) s.line(eye, { close: true, w: 2.4, alpha: seen });
    s.shape((pen) => NOSE.forEach((p, k) => (k ? pen.lineTo(...p) : pen.moveTo(...p))), { fill: 'ink', alpha: seen });
    for (const x of [384, 436]) {
      s.shape((pen) => pen.ellipse(x, 119, 7, 10.8, 0, 0, 2 * Math.PI), { fill: 'ink', alpha: seen });
      s.dot([x + 2.5, 114.5], 2.2, 'paper', { alpha: seen });
    }
    lines('seal', (k) => move(t, 0.3 + 0.45 * k, 1.1), 1 - move(t, 11.4, 1));
  },
};
