import { H, W, between, box, curve, lerp, move, random } from '../geometry.js';

/**
 * One small building, seen three times in true perspective: by two cameras, and
 * by us. The same corners are tied together across the two photographs, and
 * each thread is then pulled to where its corner stands. The shading for depth
 * is exact, because one over the distance to a flat wall changes evenly across
 * a picture of it. The mesh is only what both cameras saw, so its back is open.
 */
const less = (a, b) => a.map((v, k) => v - b[k]);
const dot = (a, b) => a.reduce((sum, v, k) => sum + v * b[k], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => a.map((v) => v / Math.hypot(...a));

/** An eye on a circle round the building, `turn` radians from the long wall. */
function look(turn, zoom, high) {
  const eye = [-17 * Math.sin(turn), high, -17 * Math.cos(turn)];
  const ahead = unit(less([0, 2.7, 0], eye));
  const across = unit([ahead[2], 0, -ahead[0]]);
  const up = cross(ahead, across);
  const see = (p) => {
    const d = less(p, eye);
    const far = dot(d, ahead);
    return [(zoom * dot(d, across)) / far, (-zoom * dot(d, up)) / far, far];
  };
  return { eye, see };
}

const [L, D, EAVES, RIDGE] = [3.4, 2.1, 3, 4.9];
const next = random(3);
/** A net of triangles over the grid `us` by `vs`, a little uneven inside. */
function net(put, us, vs) {
  const inside = (k, list) => k > 0 && k < list.length - 1;
  const at = us.map((u, i) => vs.map((v, j) => put([u + (inside(i, us) && inside(j, vs) ? 0.4 * (next() - 0.5) : 0), v + (inside(i, us) && inside(j, vs) ? 0.3 * (next() - 0.5) : 0)])));
  return at.flatMap((column, i) => column.flatMap((p, j) => [
    i + 1 < us.length && [p, at[i + 1][j]],
    j + 1 < vs.length && [p, column[j + 1]],
    i + 1 < us.length && j + 1 < vs.length && ((i + j) % 2 ? [p, at[i + 1][j + 1]] : [at[i + 1][j], column[j + 1]]),
  ].filter(Boolean)));
}
const face = (ink, points, edges, marks = []) => ({ ink, points, edges, marks, out: cross(less(points[1], points[0]), less(points[2], points[0])) });
const long = ([u, v]) => [u, v, -D];
const end = ([u, v]) => [-L, v, u];
const slope = ([u, v]) => [u, EAVES + v * (RIDGE - EAVES), -D * (1 - v)];
const hole = (put, u, v, w, h) => [[u, v], [u, v + h], [u + w, v + h], [u + w, v]].map(put);
const steps = (from, to, n) => curve((v) => v, from, to, n);

// The three sides that both cameras can see, and a chimney standing on the roof.
const [cx, cw, front, back, tall] = [1.7, 0.9, -1.3, -0.6, 5.9];
const foot = (z) => EAVES + ((D + z) / D) * (RIDGE - EAVES);
const WALLS = [
  face(0.3, [[-L, 0], [-L, EAVES], [L, EAVES], [L, 0]].map(long), net(long, steps(-L, L, 6), steps(0, EAVES, 3)), [-2.75, -1.2, 0.35, 1.9].map((u) => hole(long, u, 1.05, 0.85, 1.15))),
  face(0.05, [[D, 0], [D, EAVES], [0, RIDGE], [-D, EAVES], [-D, 0]].map(end), [...net(end, steps(-D, D, 4), steps(0, EAVES, 3)), ...[-D, -D / 2, 0, D / 2, D].map((u) => [end([u, EAVES]), end([0, RIDGE])])], [hole(end, -0.6, 0, 1.2, 1.95), hole(end, -0.4, 2.9, 0.8, 0.85)]),
  face(1, [[-L, 0], [-L, 1], [L, 1], [L, 0]].map(slope), net(slope, steps(-L, L, 6), steps(0, 1, 2))),
];
const STACK = [
  face(0.3, [[cx, foot(front), front], [cx, tall, front], [cx + cw, tall, front], [cx + cw, foot(front), front]], []),
  face(0.05, [[cx, foot(back), back], [cx, tall, back], [cx, tall, front], [cx, foot(front), front]], []),
  face(1, [[cx, tall, front], [cx, tall, back], [cx + cw, tall, back], [cx + cw, tall, front]], []),
];
const CORNERS = [[-L, RIDGE, 0], [cx, tall, front], [-L, EAVES, -D], [L, EAVES, -D], [-L, 0, -D]];
// The sun is behind and to the left, so the long wall is in its own shade.
const shade = ([x, y, z]) => [x + 0.42 * y, 0, z - 0.38 * y];
// Pines behind the house: far things shift less between the two pictures.
const PINES = [[1.5, 9.5], [4.6, 11], [-3.4, 12]].map(([x, z]) => [x, z, 5.4 + next()]);

const VIEWS = [look(1.0, 530, 1.9), look(0.36, 530, 1.9)];
const FRAME = box(-138, -122, 276, 244);
const BORDER = box(-146, -130, 292, 260);
const HOME = [320, 238];
const mesh = (turn) => look(turn, 530, 6.6);
const REST = 0.68;

export default {
  id: 'stereo',
  seconds: 18,
  still: 12,
  beats: [
    { at: 0, say: 'Two photographs of one building, taken from different sides.' },
    { at: 2.9, say: 'First, the same corners are found in both.' },
    { at: 6.6, say: 'Two lines of sight cross at one place, and that gives the distance: the nearer, the more ink.' },
    { at: 9, say: 'Pull each pair together and the corners stand up in space, with one mesh between them.' },
    { at: 13.2, say: 'Walk round it and the back is open, because neither camera saw it.' },
  ],

  draw(s, t) {
    const night = s.stock === 'dark';
    const aside = move(t, 9, 1.7);
    const place = (k) => ({ at: [lerp([170, 470][k], [110, 530][k], aside), lerp(200, 103, aside)], scale: lerp(1, 0.58, aside) });

    /** The building, face by face. Of a hollow shape, the inside goes down first. */
    const build = ({ eye, see }, lay) => {
      const facing = ({ points, out }) => dot(out, less(eye, points[0])) > 0;
      const sorted = (sides) => [...sides.filter((side) => !facing(side)), ...sides.filter(facing)];
      // The chimney stands outside the roof, so from within it is behind.
      const parts = facing(WALLS[2]) ? [WALLS, STACK] : [STACK, WALLS];
      for (const side of parts.flatMap(sorted)) lay(side, side.points.map(see), facing(side));
    };

    const shadow = ({ see }, tone) => {
      for (const { points } of [...WALLS, ...STACK]) s.fill(points.map(shade).map(see), tone);
    };

    const photograph = (view) => {
      const { see } = view;
      const level = see([0, 0, 1e6])[1];
      s.wash(FRAME, [[0, -122], night ? 'paper' : s.tint(0.66)], [[0, level], s.tint(night ? 0.55 : 0)]);
      s.fill(box(-138, level, 276, 260), s.tint(0.16));
      for (const [x, z, high] of PINES) {
        const [[px, py], [, top]] = [see([x, 0, z]), see([x, high, z])];
        const tall = py - top;
        for (const [from, to, wide] of [[0.08, 0.62, 0.24], [0.36, 0.84, 0.18], [0.62, 1, 0.12]]) {
          s.fill([[px - wide * tall, py - from * tall], [px, py - to * tall], [px + wide * tall, py - from * tall]], s.tint(night ? 0.12 : 0.62));
        }
      }
      shadow(view, s.tint(0.4));
      build(view, (side, shape) => {
        s.fill(shape, s.tint(side.ink));
        for (const mark of side.marks) s.fill(mark.map(see), 'ink');
        s.line(shape, { close: true, w: 1.8 });
      });
    };

    /** The same picture with every point inked by how near it is. */
    const depths = (view) => {
      const all = CORNERS.map((corner) => 1 / view.see(corner)[2]);
      const [low, high] = [Math.min(...all) * 0.96, Math.max(...all)];
      s.fill(BORDER, 'paper');
      // Ink under the joins, so that no paper shows between two faces.
      build(view, (_, shape) => s.line(shape, { close: true, stroke: s.tint(0.6), w: 1 }));
      build(view, (side, shape) => {
        const [[x0, y0, f0], [x1, y1, f1], [x2, y2, f2]] = shape;
        const [a, b, c, d] = [x1 - x0, y1 - y0, x2 - x0, y2 - y0];
        const [p, q] = [1 / f1 - 1 / f0, 1 / f2 - 1 / f0];
        const g = [(p * d - q * b) / (a * d - b * c), (a * q - c * p) / (a * d - b * c)];
        const go = (level) => [x0, y0].map((v, n) => v + (g[n] * (level - 1 / f0)) / (g[0] ** 2 + g[1] ** 2));
        s.wash(shape, [go(low), s.tint(0.04)], [go(high), 'ink']);
      });
    };

    VIEWS.forEach((view, k) => {
      const shown = move(t, 0.4 + 0.7 * k, 1.2);
      // The depths are wiped across the photograph, and off again.
      const [from, to] = [move(t, 8.8, 0.8), move(t, 6.8, 1)].map((p) => 280 * p - 140);
      s.group(place(k), () => {
        s.fill(BORDER, 'paper');
        s.group({ clip: FRAME }, () => {
          photograph(view);
          if (to > from) s.group({ clip: box(from, -130, to - from, 260) }, () => depths(view));
          if (shown < 1) s.fill(FRAME, 'paper', { alpha: 1 - shown });
        });
        s.line(BORDER, { close: true, stroke: s.mix('faint', 'ink', shown), w: 2.2, join: 'miter' });
      });
    });

    // The mesh: first its net, then its faces, then once round it.
    if (aside > 0) {
      const [drawn, solid] = [move(t, 9.6, 1), move(t, 10.4, 1)];
      const view = mesh(REST - 2.7 * move(t, 13.2, 4));
      s.group({ at: HOME }, () => {
        if (solid > 0) shadow(view, s.tint(0.18 * solid));
        build(view, (side, shape, outside) => {
          s.fill(shape, outside ? s.tint(side.ink) : s.tint(0.2), { alpha: solid });
          if (outside) for (const mark of side.marks) s.fill(mark.map(view.see), 'ink', { alpha: solid });
          const dark = outside && side.ink > 0.5;
          s.lines(side.edges.map((pair) => pair.map(view.see)), { stroke: s.tint(dark ? lerp(1, 0.45, solid) : 0.55), w: 1, alpha: drawn });
          s.line(shape, { close: true, w: 1.8, alpha: drawn });
        });
      });
    }

    const middle = mesh(REST);
    const held = 1 - move(t, 12.8, 0.6);
    CORNERS.forEach((corner, n) => {
      const [a, b] = VIEWS.map(({ see }, k) => {
        const { at, scale } = place(k);
        const [x, y] = see(corner);
        return [at[0] + scale * x, at[1] + scale * y];
      });
      const [x, y] = middle.see(corner);
      const knot = between(between(a, b, 0.5), [HOME[0] + x, HOME[1] + y], aside);
      const drawn = move(t, 2.9 + 0.6 * n, 1);
      s.line([a, knot, b], { p: drawn, stroke: 'seal', w: 1.5, alpha: held });
      s.dots([a, b].slice(0, drawn > 0.98 ? 2 : drawn > 0 ? 1 : 0), 3.2, 'seal', { alpha: held });
      if (aside > 0.98) s.dot(knot, 3.8, 'seal', { alpha: held });
    });
    s.text('two photographs', W / 2, 34, { anchor: 'middle', alpha: move(t, 1.4, 0.8) });
    s.text('one mesh', W - 26, H - 16, { anchor: 'end', alpha: move(t, 10.6, 0.8) });

    // Back to two empty frames, where the loop began.
    const over = move(t, 17, 1);
    if (over > 0) {
      s.fill(box(0, 0, W, H), 'paper', { alpha: over });
      for (const x of [170, 470]) s.group({ at: [x, 200] }, () => s.line(BORDER, { close: true, stroke: 'faint', w: 2.2, join: 'miter', alpha: over }));
    }
  },
};
