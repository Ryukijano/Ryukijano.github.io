import { H, W, box, curve, hatch, lerp, move, random } from '../geometry.js';

/**
 * A five-storey mill in true perspective, after no photograph in particular.
 * It starts as a blank in the landscape. Ten cameras stand in front, and each
 * piece of wall is inked when the camera that faces it fires. What none of the
 * ten photographs took in is dashed in red.
 */
const less = (a, b) => a.map((v, k) => v - b[k]);
const dot = (a, b) => a.reduce((sum, v, k) => sum + v * b[k], 0);
const unit = (a) => a.map((v) => v / Math.hypot(...a));

// A pinhole camera of our own, up and to the right. Lengths are in metres.
const EYE = [69, 10, -53];
const FOCAL = 800;
const MIDDLE = [340, 229];
const ahead = unit(less([16, 8, 2], EYE));
const across = unit([ahead[2], 0, -ahead[0]]);
const up = [ahead[1] * across[2], Math.hypot(ahead[0], ahead[2]), -ahead[1] * across[0]];
const see = (p) => {
  const d = less(p, EYE);
  const scale = FOCAL / dot(d, ahead);
  return [MIDDLE[0] + scale * dot(d, across), MIDDLE[1] - scale * dot(d, up)];
};
const HORIZON = MIDDLE[1] + (FOCAL * ahead[1]) / up[1];

const LONG = 36;
const DEEP = 11;
const EAVES = 15;
const RIDGE = 18.2;
const TOWER = 20.5;
const wall = (x0, x1, y0, y1, z = 0) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]].map(see);

/** A window with its corner at (u, v); the top floor has arches. */
const pane = (u, v, arched, put) => {
  const head = arched ? curve((a) => [u + 0.8 + 0.8 * Math.cos(a), v + 1.2 + 0.8 * Math.sin(a)], 0, Math.PI, 6) : [[u + 1.6, v + 1.9], [u, v + 1.9]];
  return [[u, v], [u + 1.6, v], ...head].map(put);
};
const bays = Array.from({ length: LONG / 3 }, (_, k) => ({
  middle: 3 * k + 1.5,
  wall: wall(3 * k, Math.min(LONG, 3 * k + 3.1), 0, EAVES),
  bands: [3, 6, 9, 12, 14.4].map((y) => [see([3 * k, y, 0]), see([3 * k + 3, y, 0])]),
  windows: [0, 1, 2, 3, 4].map((row) => pane(3 * k + 0.7, 3 * row + 0.7, row === 4, ([x, y]) => see([x, y, 0]))),
}));

// The stair tower and the chimney: a front that was seen, a side that was not.
const T = [[-5.4, 0, -1.2], [0, 0, -1.2], [0, 0, 4.2]];
const top = T.map(([x, , z]) => [x, TOWER, z]);
const peak = [-2.7, TOWER + 4.8, 1.5];
const tower = {
  front: [T[0], T[1], top[1], top[0]].map(see),
  side: [T[1], T[2], top[2], top[1]].map(see),
  roof: [top[0], top[1], peak].map(see),
  slope: [top[1], top[2], peak].map(see),
  slits: [[-4.7, 15.4], [-2.3, 15.4], [-3.5, 10.2], [-3.5, 5.2]].map(([x, y]) => pane(x, y, true, ([u, v]) => see([u, v, -1.2]))),
};
const shade = hatch(tower.front, 5, 0.9);
const ring = (y, r) => [[22 - r, y, 8 - r], [22 + r, y, 8 - r], [22 + r, y, 8 + r]].map(see);
const stack = [[0, 1.8], [26.6, 1.2], [26.6, 1.6], [28, 1.6]].map(([y, r]) => ring(y, r));
// From the yard the eaves hide the chimney up to here.
const hidden = ring(19.6, 1.36);
const chimney = {
  front: [hidden[0], ...stack.slice(1).map((r) => r[0]), ...stack.slice(1).map((r) => r[1]).reverse(), hidden[1]],
  foot: [stack[0][0], hidden[0], hidden[1], stack[0][1]],
  side: [...stack.map((r) => r[1]), ...stack.map((r) => r[2]).reverse()],
};
const roof = [[0, EAVES, 0], [LONG, EAVES, 0], [LONG, RIDGE, DEEP / 2], [0, RIDGE, DEEP / 2]].map(see);
const gable = [[LONG, 0, 0], [LONG, 0, DEEP], [LONG, EAVES, DEEP], [LONG, RIDGE, DEEP / 2], [LONG, EAVES, 0]].map(see);

/** The three faces of a box that our own eye can see. */
const block = (middle, axes) => axes.map((axis, k) => {
  const side = Math.sign(dot(axis, less(EYE, middle)));
  const [u, v] = [axes[(k + 1) % 3], axes[(k + 2) % 3]];
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => see(middle.map((c, n) => c + side * axis[n] + i * u[n] + j * v[n])));
});

// Two rows of cameras. The first takes the tower and its spire, and the others
// four metres of the long wall each, one of them with the chimney above it. They
// stand too close under the eaves to see the roof, and none is past the end.
const cameras = [4, 0, 7, 2, 9, 5, 1, 8, 3, 6].map((turn, k) => {
  const aim = k ? 4 * k - 2 : -2.7;
  const [x, z] = k % 2 ? [aim + 1, 0.3 * k - 13] : [aim - 1, 0.3 * k - 19.5];
  const to = unit([aim - x, 0, -z]);
  const axes = (long, wide, tall) => [to.map((v) => v * long), [to[2] * wide, 0, -to[0] * wide], [0, tall, 0]];
  const at = (far) => [x + far * to[0], 2.3, z + far * to[2]];
  const [half, high, far] = k ? [2, EAVES, 0] : [2.7, 22.4, -1.2];
  const top = k === 6 ? [[20.4, 28, 6.4], [23.6, 28, 6.4]] : [[aim - half, high, far], [aim + half, high, far]];
  return {
    aim,
    fires: 1.4 + 0.7 * turn,
    beam: [at(1), ...top, [aim + half, 0, far]].map(see),
    legs: [0.4, 2.5, 4.6].map((a) => [[x, 2, z], [x + 0.95 * Math.cos(a), 0, z + 0.95 * Math.sin(a)]].map(see)),
    body: [...block(at(0.95), axes(0.45, 0.32, 0.32)), ...block(at(0), axes(0.6, 0.55, 0.62))],
  };
});

// Setts in the yard: short strokes on the ground plane, so that it lies flat.
const next = random(5);
const setts = Array.from({ length: 130 }, () => {
  const [x, z] = [lerp(-34, 60, next()), lerp(-24, -2, next())];
  return [[x, 0, z], [x + lerp(0.7, 2.2, next()), 0, z]].map(see);
}).filter(([, [, y]]) => y < 366);
const hills = [
  [0.12, [[0, 30], [70, 38], [150, 26], [260, 15], [430, 18], [540, 34], [600, 46], [640, 40]]],
  [0.24, [[0, 12], [90, 21], [200, 9], [420, 4], [520, 9], [580, 20], [640, 26]]],
].map(([share, line]) => [share, [[0, 0], ...line, [W, 0]].map(([x, y]) => [x * 1.06 - 20, HORIZON - y])]);

export default {
  id: 'mill',
  seconds: 15,
  still: 12.8,
  small: { at: [5, -1], scale: 1.05 },
  beats: [
    { at: 0, say: 'A mill stands blank, with ten cameras set up in front of it.' },
    { at: 2, say: 'Each photograph fixes the piece of wall it was pointed at.' },
    { at: 8, say: 'They give one good wall, and nothing of the roof or the end wall.' },
    { at: 9.6, say: 'Everything dashed in red has to come from old records, or be guessed.' },
  ],

  draw(s, t) {
    const on = 1 - move(t, 14, 1);
    const seen = (p, from = 'faint', to = 'ink') => s.mix(from, to, p * on);
    const tone = (p, share) => s.mix('paper', s.tint(share), p * on);
    // How far the photograph from camera `k` has come up.
    const developed = (k) => move(t, cameras[k].fires + 0.15, 0.8);
    const guess = (points, start) => {
      s.fill(points, 'paper');
      s.line(points, { close: true, stroke: 'faint', w: 1.2 });
      s.line(points, { close: true, p: move(t, start, 1.3), stroke: seen(1, 'paper', 'seal'), w: 2.2, dash: [7, 5] });
    };
    const face = (points, share, p) => {
      if (share) s.fill(points, tone(p, share));
      s.line(points, { close: true, stroke: seen(p), w: lerp(1.2, 2.2, p) });
    };

    // Sky, moor and yard, run past the edges. The dark stock is lit from the
    // horizon instead, so that it is night there and the windows are lit.
    const sky = s.stock === 'dark' ? [0, 0.06, 0.34] : [0.86, 0.4, 0];
    const band = (from, to) => box(-20, from, W + 40, to - from);
    s.wash(band(-20, 74), [[0, 0], s.tint(sky[0])], [[0, 74], s.tint(sky[1])]);
    s.wash(band(73.5, HORIZON), [[0, 73.5], s.tint(sky[1])], [[0, HORIZON - 18], s.tint(sky[2])]);
    for (const [share, hill] of hills) s.fill(hill, s.tint(share));
    s.wash(band(HORIZON, H + 20), [[0, HORIZON], s.tint(0.16)], [[0, 366], 'paper']);
    s.lines(setts, { stroke: s.tint(0.32), w: 1.3 });

    guess(chimney.side, 11.2);
    guess(chimney.foot, 11.2);
    face(chimney.front, 1, developed(6));
    guess(tower.side, 10.4);
    guess(tower.slope, 10.6);
    face(tower.front, 0.26, developed(0));
    s.lines(shade, { w: 1.1, alpha: developed(0) * on });
    face(tower.roof, 1, developed(0));
    for (const slit of tower.slits) s.fill(slit, tone(developed(0), 1));

    guess(roof, 9.6);
    guess(gable, 10);
    for (const { middle, wall: brick, bands, windows } of bays) {
      const p = Math.max(...cameras.map(({ aim }, k) => (k && Math.abs(aim - middle) < 2 ? developed(k) : 0)));
      s.fill(brick, tone(p, 0.13));
      if (p * on > 0) s.lines(bands, { stroke: tone(p, 0.42), w: 1, cap: 'butt' });
      for (const w of windows) {
        s.fill(w, tone(p, 1));
        if (p * on < 1) s.line(w, { close: true, stroke: seen(p), w: 1.2 });
      }
    }
    face(wall(0, LONG, 0, EAVES), 0, move(t, 8.4, 0.8));

    for (const { fires, beam, legs, body } of cameras) {
      const flash = move(t, fires, 0.25) * (1 - move(t, fires + 0.4, 0.6));
      s.fill(beam, 'muted', { alpha: 0.28 * flash });
      const p = move(t, fires, 0.3);
      s.lines(legs, { stroke: seen(p), w: 1.6 });
      for (const side of body) s.line(side, { close: true, stroke: 'paper', w: 4 });
      for (const side of body) {
        s.fill(side, seen(p, 'paper'));
        s.line(side, { close: true, stroke: p * on > 0.5 ? s.tint(0.62) : 'faint', w: 1 });
      }
    }

    s.text('seen in ten photographs', 26, H - 11, { fill: 'ink', alpha: move(t, 8.4, 0.8) * on });
    s.text('guessed', W - 26, H - 11, { fill: 'seal', anchor: 'end', alpha: move(t, 10, 1) * on });
  },
};
