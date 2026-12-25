import { W, H, between, box, clamp, curve, distance, move, random, ring } from '../geometry.js';

/**
 * Three tools seen down an endoscope. The camera drifts, one of them leaves the
 * view, and the tracker keeps its place by moving it exactly as far as the ground
 * has moved since. The ground is a made-up relief, engraved with short strokes
 * that run downhill; the tools and the camera's path are made up too.
 */
const SECONDS = 16;
const [EYE, R] = [[352, 200], 164];
const VIEW = ring(EYE, R, 0, 2 * Math.PI, 96);
const PRINT = box(24, 24, 592, 352);

const WAVES = [[0.021, 0.012, 0.3, 1], [-0.013, 0.026, 1.9, 0.9], [0.034, -0.021, 4.1, 0.5], [0.009, 0.041, 2.2, 0.45]];
const height = (x, y) => WAVES.reduce((sum, [a, b, c, w]) => sum + w * Math.sin(a * x + b * y + c + 0.9 * Math.sin(0.017 * y - 0.011 * x + c)), 0);

function engrave() {
  const r = random(3);
  const strokes = [];
  for (let y = 0; y < 440; y += 11) {
    for (let x = 160; x < 740; x += 11) {
      const at = [x + 9 * r(), y + 9 * r()];
      const fall = [height(at[0] + 1, at[1]) - height(at[0] - 1, at[1]), height(at[0], at[1] + 1) - height(at[0], at[1] - 1)];
      const steep = Math.hypot(...fall);
      const [u, v] = fall.map((d) => (d / steep) * clamp(steep * 105, 1.5, 9));
      strokes.push({ at, steep, ends: [[at[0] - u, at[1] - v], [at[0] + u, at[1] + v]] });
    }
  }
  return strokes;
}

const mirror = (points) => [...points, ...points.map(([x, y]) => [x, -y]).reverse()];
/** Half a jaw or a blade, turned about the pin that holds it. */
const swing = (points, a) => points.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a) - 60, x * Math.sin(a) + y * Math.cos(a)]);
const SHAFT = [[-480, -18], [-82, -18], [-75, -13], [-70, -13], [-66, -15], [-55, -14]];
const MARK = [-104, 0];

/** Each tool is one outline, its tip at the origin and its shaft running back along x. */
const TOOLS = [
  { // a grasper
    at: [308, 178],
    away: [0, 0],
    turn: -0.45,
    mark: [11, 0, 36],
    shape: (open, teeth = 4) => mirror([...SHAFT, ...swing([[18, -12], [44, -11], [60, -6], [64, 0], ...curve((x) => x, 59, 13, 12).map((x, k) => [x, k % 2 ? 0 : -teeth])], -open), [-46, 0]]),
    cuts: (open) => [[[-60.1, 0], [-60, 0], 9], ...[1, -1].map((d) => [...swing([[16, 7.5 * d], [44, 6.5 * d]], d * open), 2.6])],
  },
  { // a hook
    at: [392, 186],
    away: [34, 8],
    turn: 2.05,
    mark: [15, Math.PI, 3],
    shape: () => [[-480, -18], [-72, -18], [-60, -14], [-36, -7], [-28, -5], [-10, -5], [-1, -2], [3, 6], [3, 27], [0, 31], [-5, 31], [-7, 27], [-7, 10], [-10, 5], [-28, 5], [-36, 7], [-60, 14], [-72, 18], [-480, 18]],
    cuts: () => [[[-60, -14], [-60, 14], 2.6], [[-71, -18], [-71, 18], 2.6]],
  },
  { // scissors
    at: [372, 232],
    away: [56, 12],
    turn: -2.2,
    mark: [14.5, Math.PI / 4, 4],
    shape: (open) => mirror([...SHAFT, ...swing([[8, -12], [30, -11], [60, -6], [82, 0]], -1.35 * open), [-50, 0]]),
    // The edge of one blade runs on across the other, past the pin.
    cuts: (open) => [[[-50, 0], ...swing([[-27, -8]], 1.35 * open), 2.2], [[-62.1, 3.4], [-62, 3.4], 7]],
  },
];

/** Where the camera is looking: it wanders off to the right, waits, and comes back. */
const camera = (t) => {
  const [out, down, home] = [move(t, 2.4, 3.2), move(t, 6, 2.2), move(t, 9.6, 3.2)];
  return [154 * (out - home) + 5 * Math.sin((4 * Math.PI * t) / SECONDS), (24 * down - 14) * (out - home) + 4 * Math.sin((6 * Math.PI * t) / SECONDS)];
};
const onSheet = (at, t) => at.map((v, k) => v - camera(t)[k]);
/** Out of sight, the grasper is moved a little by the hand that holds it. */
const hidden = (t) => move(t, 6.5, 2) - move(t, 13, 1.6);
const place = (t, k = 0) => {
  const moved = k ? move(t, 3, 3) - move(t, 9.8, 3) : 0;
  return [TOOLS[k].at[0] + TOOLS[k].away[0] * moved + (k ? 0 : 9 * hidden(t)), TOOLS[k].at[1] + TOOLS[k].away[1] * moved - (k ? 0 : 13 * hidden(t))];
};

export default {
  id: 'tool-tracks',
  seconds: SECONDS,
  still: 7.4,
  beats: [
    { at: 0, say: 'Three tools under one camera. Each is given a mark of its own.' },
    { at: 2.6, say: 'The camera drifts, and one tool slides out of view.' },
    { at: 5.2, say: 'Its place is kept. The outline moves exactly as far as the ground does.' },
    { at: 10.2, say: 'The camera turns back, and a tool comes in.' },
    { at: 12, say: 'It is close to where one was expected, so it is not a stranger. It keeps its mark.' },
  ],

  setup() {
    const times = curve((t) => t, 0, SECONDS, 60 * SECONDS);
    const away = times.filter((t) => distance(onSheet(place(t), t), EYE) > R);
    return { ground: engrave(), gone: away[0], seen: away.at(-1) };
  },

  draw(s, t, { ground, gone, seen }) {
    s.fill(PRINT);
    const open = 0.24 + 0.1 * Math.sin((8 * Math.PI * t) / SECONDS);
    const given = (k) => move(t, 0.7 + 0.5 * k, 0.6) * (1 - move(t, 15.2, 0.7));
    const missed = move(t, gone - 0.3, 0.6) - move(t, 14.2, 0.7);
    const matched = seen + 1.7; // until then, a tool that comes in is a stranger with no mark

    s.group({ clip: VIEW }, () => {
      s.dot(EYE, R + 2, s.mix('paper', 'muted', 0.55));
      s.splat([EYE[0] - 8, EYE[1] - 12], [R * 1.5, R * 1.5], 0, 'paper');
      const [dx, dy] = camera(t);
      const near = ground.filter(({ at }) => distance([at[0] - dx, at[1] - dy], EYE) < R + 9);
      for (const [low, high, w] of [[0, 0.035, 1.1], [0.035, 0.062, 1.7], [0.062, 9, 2.5]]) {
        s.lines(near.filter(({ steep }) => steep >= low && steep < high).map(({ ends }) => ends.map(([x, y]) => [x - dx, y - dy])), { w });
      }
      TOOLS.forEach(({ turn, shape, cuts, mark: [r, from, sides] }, k) => s.group({ at: onSheet(place(t, k), t), turn }, () => {
        s.line(shape(open), { close: true, stroke: 'paper', w: 6 });
        s.fill(shape(open));
        for (const [a, b, w] of cuts(open)) s.line([a, b], { stroke: 'paper', w });
        if (!k && t > gone && t < matched) return;
        const mark = ring(MARK, r * given(k), from, from + 2 * Math.PI, sides);
        s.shape((pen) => mark.forEach((p, n) => pen[n ? 'lineTo' : 'moveTo'](...p)), { fill: k ? 'paper' : s.mix('paper', 'seal', missed), stroke: 'paper', w: 2.4 * given(k), join: 'miter' });
      }));
    });

    // The lost tool: where it was last seen, moved since by as much as the ground.
    const kept = move(t, gone - 0.3, 0.6) * (1 - move(t, matched, 0.5));
    if (kept) {
      const at = between(onSheet(place(gone), t), onSheet(place(t), t), move(t, matched - 0.9, 0.9));
      const ghost = (stroke) => s.group({ at, turn: TOOLS[0].turn, alpha: kept }, () => s.line(TOOLS[0].shape(0.2, 0), { close: true, stroke, w: 2.6, dash: [9, 8] }));
      s.group({ clip: PRINT }, () => {
        ghost('paper');
        s.group({ clip: VIEW }, () => ghost('seal'));
        s.group({ at, turn: TOOLS[0].turn, alpha: kept }, () => s.dot(MARK, 11, 'seal', { stroke: 'paper', w: 2.4 }));
      });
      s.text('expected here', 44, 350, { fill: 'paper', alpha: kept * (1 - move(t, seen - 0.4, 0.5)) });
    }
  },
};
