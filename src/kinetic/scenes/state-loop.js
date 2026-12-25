import { clamp, curve, ease, move, ring } from '../geometry.js';

/**
 * A circuit with a memory, reduced to one qubit. Its state is a point on a
 * ball, and one step of the circuit is two turns: one about the x axis, one
 * about the y axis, by the same angle. The large ball carries the state from
 * step to step. The small one is put back to the start before every step. Both
 * paths are those rotations worked out exactly; neither is the prototype's.
 */
const STEPS = 12;
const AXES = [[1, 0, 0], [0, 1, 0]];
const START = [0, 0, 1];

const dot = (a, b) => a.reduce((sum, v, k) => sum + v * b[k], 0);
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const unit = (v) => v.map((x) => x / Math.hypot(...v));

/** `v` turned about `axis` by `angle`: Rodrigues' formula, so its length never changes. */
function turned(v, axis, angle) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const side = cross(axis, v);
  const along = dot(axis, v) * (1 - c);
  return v.map((x, k) => c * x + s * side[k] + along * axis[k]);
}

// Looking down on the side of the ball that the path keeps to.
const EYE = unit([-1, -1, 0.88]);
const RIGHT = unit(cross(START, EYE));
const UP = cross(EYE, RIGHT);
const see = (v) => [dot(v, RIGHT), -dot(v, UP), dot(v, EYE)];

/** The stretches of a line on the ball that are on its near side. */
function near(points) {
  const runs = [[]];
  for (const p of points.map(see)) {
    if (p[2] > 0) runs.at(-1).push(p);
    else if (runs.at(-1).length) runs.push([]);
  }
  return runs.filter((run) => run.length > 1);
}

/** A strip `wide` across along a line, to lift the line clear of what it crosses. */
function strip(points, wide) {
  const side = (sign) => points.map(([x, y], k) => {
    const [a, b] = [points[Math.max(0, k - 1)], points[Math.min(points.length - 1, k + 1)]];
    const reach = (sign * wide) / 2 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
    return [x - reach * (b[1] - a[1]), y + reach * (b[0] - a[0])];
  });
  return [...side(1), ...side(-1).reverse()];
}

const lines = [];
for (let k = 0; k < 12; k += 1) {
  const a = (k * Math.PI) / 6;
  lines.push(curve((b) => [Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b)], 0.26, Math.PI - 0.26, 24));
  if (k && k < 6) lines.push(curve((b) => [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)], 0, 2 * Math.PI, 60));
}
const GRID = lines.flatMap(near);

export default {
  id: 'state-loop',
  seconds: 17,
  still: 14.6,
  beats: [
    { at: 0, say: 'The state of one qubit is a point on a ball.' },
    { at: 1, say: 'One step of the circuit is two turns, each about its own fixed axis.' },
    { at: 3.6, say: 'The next step makes the same two turns, starting from wherever the last one stopped.' },
    { at: 7.4, say: 'Wipe the state before each step, as on the small ball, and it retraces one short path for ever.' },
    { at: 11.6, say: 'Remember it, and twelve identical steps wind a whole net.' },
  ],
  knobs: [{ id: 'angle', label: 'Size of each turn', min: 95, max: 130, step: 1, value: 119, unit: '°' }],

  setup: ({ angle }) => {
    const size = (angle * Math.PI) / 180;
    let state = START;
    return Array.from({ length: 2 * STEPS }, (_, k) => {
      const from = state;
      const turn = (p) => turned(from, AXES[k % 2], size * p);
      state = turn(1);
      return { turn, whole: curve(turn, 0, 1, 24) };
    });
  },

  draw(s, t, arcs) {
    const on = 1 - move(t, 16, 1);
    // The first step is slow enough to follow, and each one after it a little quicker.
    const done = 2 * STEPS * clamp((t - 1) / 11) ** 1.6;
    const part = (at, k) => (at >= k + 1 ? arcs[k].whole : curve(arcs[k].turn, 0, ease(clamp(at - k)), 24));

    /** A ball at `middle`, and `body` drawn on it with the rim as its edge. */
    const ball = (middle, r, body) => {
      const put = (points) => points.map(([x, y]) => [middle[0] + r * x, middle[1] + r * y]);
      s.group({ clip: ring(middle, r, 0, 2 * Math.PI, 90) }, () => body(put));
    };
    /** The state itself, if it is on the near side. As the loop ends it fades back to the start. */
    const mark = (put, point, r, fill, style) => {
      for (const [at, alpha] of [[see(point), on], [see(START), 1 - on]]) if (at[2] > 0) s.dot(put([at])[0], r, fill, { ...style, alpha });
    };

    // Lacquer: one graded wash, with the light from the upper left on either stock.
    const [middle, r] = [[212, 200], 178];
    const shine = s.stock === 'dark' ? ['ink', s.tint(0.72)] : [s.tint(0.72), 'ink'];
    ball(middle, r, (put) => {
      const [light, shade] = put([[-0.6, -0.8], [0.1, 0.3]]);
      const lacquer = (points, alpha) => s.wash(points, [light, shine[0]], [shade, shine[1]], { alpha });
      lacquer(ring(middle, r, 0, 2 * Math.PI, 90));
      for (const line of GRID) s.line(put(line), { stroke: s.tint(0.62), w: 1 });
      const now = Math.min(2 * STEPS - 1, Math.floor(done));
      for (let k = 0; k <= now; k += 1) {
        const drawn = part(done, k);
        // Each thread is laid over the ones before it, so it breaks them where they cross.
        for (const run of near(drawn.slice(2, -2))) lacquer(strip(put(run), 6.6), on);
        for (const run of near(drawn)) s.line(put(run), { stroke: 'paper', w: 2.4, alpha: on });
      }
      s.line(ring(middle, r - 1, 0, 2 * Math.PI, 90), { close: true, stroke: shine[1], w: 3 });
      mark(put, part(done, now).at(-1), 7, 'seal', { stroke: 'paper' });
    });

    const [small, q] = [[544, 280], 66];
    s.dot(small, q, 'paper', { stroke: 'faint', w: 1.6 });
    ball(small, q, (put) => {
      for (const line of GRID) s.line(put(line), { stroke: 'faint', w: 1 });
      const at = done >= 2 * STEPS ? 2 : done % 2;
      const drawn = [0, 1].filter((k) => !k || at > k).map((k) => part(at, k));
      for (const run of drawn.flatMap(near)) s.line(put(run), { stroke: 'muted', w: 2, alpha: on });
      mark(put, drawn.at(-1).at(-1), 4, 'muted');
    });

    s.text('remembers', 356, 62);
    s.text('forgets', 544, 378, { anchor: 'middle', fill: 'muted' });
  },
};
