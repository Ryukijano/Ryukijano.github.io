import { W, box, clamp, distance, move, ring } from '../geometry.js';

/**
 * Study III. A tree of circuit traces, routed as a board would be: straight
 * runs, half-right corners, one even gap, and no trace crossing another.
 * Nineteen of them share a trunk, and each branch takes the outermost ones.
 */
const GAP = 7.4;
const ROOT = 338;
const TRUNK = [[344, ROOT], [344, 304], [306, 266], [306, 206]];
const TOP = [...TRUNK, [332, 180]];
/** Each branch: its way out from the root, the side it leaves on, and its pads from left to right. */
const BRANCHES = [
  { way: [...TRUNK.slice(0, 2), [236, 196], [0, 196]], side: -1, pads: [[44, 198], [77, 182], [110, 174], [143, 178], [176, 192]] },
  { way: [...TOP, [332, 146], [298, 112], [0, 112]], side: -1, pads: [[138, 101], [171, 86], [204, 79], [237, 86]] },
  { way: [...TOP, [332, 140]], side: 0, pads: [[295, 64], [327, 52], [359, 47], [391, 52], [423, 64]] },
  { way: [...TRUNK, [362, 150], [W, 150]], side: 1, pads: [[466, 130], [499, 116], [532, 110], [565, 118], [598, 134]] },
];

/** The line that runs `d` to the right of `points`, its corners kept sharp. */
function beside(points, d) {
  const heading = (k) => {
    const [a, b] = [points[k], points[k + 1]];
    return [(b[0] - a[0]) / distance(a, b), (b[1] - a[1]) / distance(a, b)];
  };
  return points.map(([x, y], k) => {
    const [a, b] = [heading(Math.max(0, k - 1)), heading(Math.min(k, points.length - 2))];
    const out = d / (1 + a[0] * b[0] + a[1] * b[1]);
    return [x - (a[1] + b[1]) * out, y + (a[0] + b[0]) * out];
  });
}

const LANES = BRANCHES.flatMap((branch) => branch.pads.map((pad, n) => ({ ...branch, pad, n })));
const TRACES = LANES.map(({ way, side, pads, pad: [x, y], n }, lane) => {
  const line = beside(way, (lane - (LANES.length - 1) / 2) * GAP);
  // The last corner: off the end of the trunk for the top branch, off the branch for the rest.
  const [cx, cy] = line.pop();
  const turn = side ? [x - 11 * side, cy] : [cx, cy + Math.abs(n - 2) * 0.41 * GAP];
  const points = [[line[0][0], ROOT], ...line.slice(1), turn, [x, turn[1] - Math.abs(x - turn[0])], [x, y + 13]];
  return {
    points,
    pad: pads[n],
    long: points.slice(1).reduce((sum, p, k) => sum + distance(points[k], p), 0),
    ink: lane === 11 ? 'muted' : 'ink',
    // A crown is one wash, however many rounds it is cut from.
    crown: [Math.min(...pads.map((p) => p[1])) - 32, Math.max(...pads.map((p) => p[1])) + 20],
  };
});

export default {
  id: 'study-tree',
  seconds: 14,
  still: 10,
  beats: [
    { at: 0, say: 'Nineteen traces wait in one root pad.' },
    { at: 1.6, say: 'They climb side by side, and leave the trunk a few at a time.' },
    { at: 7.5, say: 'Each ends in a square of its own. One is picked out from root to tip.' },
  ],

  draw(s, t) {
    const on = 1 - move(t, 12.8, 1.1);
    const climbed = 70 * clamp(t - 0.6, 0, 7.4);
    const landed = (long) => move(climbed, long - 2, 60);

    BRANCHES.forEach(({ pads }) => {
      const mine = TRACES.filter(({ pad }) => pads.includes(pad));
      for (const { pad, long } of mine) s.fill(ring(pad, 36 * landed(long)), 'paper');
      for (const { pad, long, crown: [top, foot] } of mine) {
        s.wash(ring(pad, 32 * landed(long)), [[0, top], s.tint(0.42 * on)], [[0, foot], 'paper']);
      }
    });
    for (const { points, pad: [x, y], long, ink } of TRACES) {
      const square = (half, tone, style) => s.fill(box(x - half, y - half, 2 * half, 2 * half), tone, style);
      square(14, 'paper');
      s.line(box(x - 14, y - 14, 28, 28), { close: true, stroke: 'faint', w: 1.2 });
      s.line(points, { stroke: 'faint', w: 1.2 });
      s.line(points, { p: climbed / long, stroke: ink, w: s.quiet ? 3 : 4.6, cap: 'butt', join: 'miter', alpha: on });
      square(14 * landed(long), ink, { alpha: on });
      square(4.5 * landed(long), 'paper');
    }
    // The root pad stays: every loop grows out of it.
    s.fill(box(244, ROOT, 200, 30), 'ink');
    s.fill(box(258, 366, 34, 10), 'ink');
    s.fill(box(396, 366, 34, 10), 'ink');
    s.line(box(251, 344, 186, 18), { close: true, stroke: 'paper', w: 1.5 });
  },
};
