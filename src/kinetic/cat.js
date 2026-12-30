import { along, lerp } from './geometry.js';

/**
 * One cat, sitting, in a red collar. It is ten units to the tips of its ears,
 * stands on y = 0 and faces along z. It is drawn as two outlines, from the front
 * and from the side, and a tail in the round. `paintCat` prints those, and
 * `splats` fills them out, so every picture is of the same cat.
 */

/** A smooth line through a few points, in any number of dimensions. */
const smooth = (p, n = 7) => [
  ...p.slice(1).flatMap((c, k) => {
    const [a, b, d] = [p[Math.max(0, k - 1)], p[k], p[Math.min(p.length - 1, k + 2)]];
    return Array.from({ length: n }, (_, j) => b.map((v, i) => {
      const t = j / n;
      return v + (t * (c[i] - a[i] + t * (2 * a[i] - 5 * v + 4 * c[i] - d[i] + t * (3 * v - a[i] - 3 * c[i] + d[i])))) / 2;
    }));
  }),
  p.at(-1),
];
/** A line with corners: a smooth run between each and the next. */
const cornered = (...runs) => runs.flatMap((run) => smooth(run));
const mirror = (line) => line.map(([x, y]) => [-x, y]);
const both = (...lines) => lines.flatMap((line) => [line, mirror(line)]);

const HALF = cornered(
  [[0, 8.72], [0.35, 8.74], [0.72, 8.84]],
  [[0.72, 8.84], [1.12, 9.35], [1.62, 9.95]],
  [[1.62, 9.95], [1.98, 9], [2.17, 7.95], [2.03, 7], [1.5, 6.2], [1.4, 5.3], [1.55, 4.2], [1.75, 3.2], [2.26, 2.25], [2.55, 1.25], [2.4, 0.4], [2.05, 0]],
);
const FRONT = [...HALF, ...mirror(HALF).reverse()];
const SIDE = cornered(
  [[1.35, 8.78], [1.02, 9.4], [0.62, 9.95]],
  [[0.62, 9.95], [0.28, 9.25], [-0.15, 8.5]],
  [[-0.15, 8.5], [-0.66, 7.4], [-0.74, 6.3], [-1.5, 4.9], [-2.45, 3.15], [-2.85, 1.45], [-2.2, 0]],
  [[-2.2, 0], [2.7, 0]],
  [[2.7, 0], [2.84, 0.32], [2.5, 0.66], [2.02, 0.84]],
  [[2.02, 0.84], [1.9, 2.4], [2.1, 4.2], [1.98, 5.4], [1.55, 6.25]],
  [[1.55, 6.25], [2.2, 6.4], [2.6, 6.75], [2.62, 7.05]],
  [[2.62, 7.05], [2.76, 7.25], [2.6, 7.5], [2.2, 8.1], [1.8, 8.6], [1.35, 8.78]],
);
const TAIL = [[0, 1.5, -2.7], [0.3, 0.7, -3.3], [1.3, 0.42, -3.7], [2.9, 0.42, -3.2], [3.85, 0.55, -2], [3.95, 1.1, -0.95], [3.5, 1.7, -0.45]];
/** The middle of the tail, with its end flicked `wag` of the way up. */
export const tailAt = (wag = 0) => smooth(TAIL.map(([x, y, z], k) => {
  const free = wag * (Math.max(0, k - 2) / 4) ** 2;
  return [x + 0.2 * free, y + 1.5 * free, z - 0.9 * free];
}));
const THICK = 0.74;

const COLLAR = [
  smooth([[-1.6, 6.1], [-0.8, 5.76], [0, 5.66], [0.8, 5.76], [1.6, 6.1]]),
  smooth([[-1, 6.2], [0.2, 5.78], [1.1, 5.74], [2, 6.02]]),
];
// What is cut out of the black: the lines, and the paper left for the eyes.
const LINES = [
  [
    ...both([[0, 6.8], [0.08, 6.6], [0.32, 6.52], [0.56, 6.6]], [[1.2, 3.7], [1.04, 2.5], [1.08, 1.1], [1.22, 0.5], [1.14, 0.08]], [[1.32, 8.74], [1.48, 9.1], [1.62, 9.5]]).map((line) => smooth(line)),
    ...both([[0.62, 6.9], [1.94, 7.1]], [[0.64, 6.75], [1.9, 6.75]], [[0.6, 6.6], [1.72, 6.42]], [[0.42, 0.08], [0.42, 0.42]], [[0.78, 0.08], [0.78, 0.42]]),
    [[0, 0.08], [0, 2.6]],
  ],
  [
    ...[[[-1.5, 2.72], [-0.85, 3.05], [0.15, 2.75], [0.7, 1.7], [0.42, 0.72]], [[-0.9, 0.62], [0.42, 0.72], [1.02, 0.56], [1.18, 0.1]], [[1.02, 3.7], [1.1, 2.3], [1.16, 1]], [[0.45, 8.6], [0.62, 9.05], [0.66, 9.5]], [[2.6, 6.98], [2.3, 6.84], [2.02, 6.9]]].map((line) => smooth(line)),
    [[2.2, 0.08], [2.2, 0.36]], [[2.5, 0.08], [2.5, 0.36]], [[2, 7.12], [0.9, 7.3]], [[1.98, 6.98], [0.84, 6.96]], [[1.94, 6.82], [0.96, 6.62]],
  ],
];
const EYES = [
  both(cornered([[0.42, 7.2], [0.78, 7.76], [1.52, 7.86]], [[1.52, 7.86], [1.28, 7.24], [0.42, 7.2]])),
  [cornered([[2.24, 7.48], [1.96, 7.82], [1.48, 7.8]], [[1.48, 7.8], [1.76, 7.4], [2.24, 7.48]])],
];
const SLITS = [both([[0.98, 7.64], [0.98, 7.36]]), [[[1.94, 7.69], [1.94, 7.52]]]];
const NOSE = [[-0.2, 7], [0.2, 7], [0, 6.8]];

/** The outlines let go: evenly spaced, with each point drawn towards its neighbours. */
const STEPS = 200;
const melt = (outline) => {
  const sharp = Array.from({ length: STEPS }, (_, k) => along([...outline, outline[0]], k / STEPS));
  const reach = Array.from({ length: 41 }, (_, k) => k - 20);
  return sharp.map((_, k) => reach.reduce(([x, y], d) => {
    const [a, b] = sharp[(k + d + STEPS) % STEPS];
    return [x + a / reach.length, y + b / reach.length];
  }, [0, 0]));
};
const SOFT = [FRONT, SIDE].map(melt);

// Seen from the front, from its left, from behind and from its right.
const views = [([x, y]) => [x, y], ([, y, z]) => [-z, y], ([x, y]) => [-x, y], ([, y, z]) => [z, y]];
const facing = (side) => (side === 1 ? mirror : (line) => line);

/** Its outline and tail from one side, and the soft shape they come out of. */
export const catFrom = (side, wag = 0) => ({
  body: facing(side)([FRONT, SIDE][side % 2]),
  soft: facing(side)(SOFT[side % 2]),
  tail: tailAt(wag).map(views[side]),
  thick: THICK,
});

/**
 * The cat printed from one side. `put` places a point of it on the sheet, where
 * a unit is `unit` long, and `awake` is how far its face and lines have come.
 */
export function paintCat(s, side, put, { unit, awake = 1, wag = 0, blink = 0, line = 0.075 * unit }) {
  const place = (points) => facing(side)(points).map(put);
  const [kind, { body, tail }] = [side % 2, catFrom(side, wag)];
  const swish = tail.map(put);
  const curl = () => {
    if (kind) s.fill(swish.slice(0, 27), 'ink'); // Out and back, with no gap between.
    s.line(swish, { w: THICK * unit });
  };
  if (side === 0 || side === 3) curl();
  s.fill(body.map(put), 'ink');
  if (side !== 2) {
    for (const stroke of LINES[kind]) s.line(place(stroke), { stroke: 'paper', w: line, alpha: awake });
    const lid = (points) => points.map(([x, y]) => [x, lerp(y, 7.4, 0.92 * blink)]);
    for (const eye of EYES[kind]) s.fill(place(lid(eye)), 'paper', { alpha: awake });
    if (blink < 0.5) for (const slit of SLITS[kind]) s.line(place(lid(slit)), { w: 0.2 * unit, alpha: awake });
    if (!kind) s.fill(NOSE.map(put), 'paper', { alpha: awake });
  }
  s.group({ clip: body.map(put), alpha: awake }, () => {
    s.line(place(COLLAR[kind]), { stroke: 'seal', w: 0.36 * unit });
    // Where the tail lies across the body, a line of paper parts the two.
    if (side === 1 || side === 2) s.line(side === 1 ? swish.slice(15) : swish, { stroke: 'paper', w: THICK * unit + 2 * line, cap: side === 1 ? 'round' : 'butt' });
  });
  if (side !== 2) s.dot(place([kind ? [1.94, 5.66] : [0, 5.4]])[0], 0.26 * unit, 'seal', { alpha: awake });
  if (side === 1 || side === 2) curl();
}
