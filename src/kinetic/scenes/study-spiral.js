import { clamp, lerp } from '../geometry.js';

/**
 * Study I. A spiral tunnel, seen from inside. Every ring is 1.3 times the one
 * beyond it, so letting the whole sheet grow by that much puts each ring where
 * its neighbour was. The ink is heavier on the side away from the light, and
 * there the rings close up into one wall. The thread goes round once in six
 * rings, and the loop is six rings long.
 */
const GROWTH = 1.3;
const RINGS = 19;
const ROUND = 6;
const radius = (k) => 7 * GROWTH ** k;
/** The middle of a ring: the nearer the ring, the further it leans down and to the left. */
const middle = (r) => [420 - 0.61 * r, 170 + 0.22 * r];

export default {
  id: 'study-spiral',
  seconds: 18,
  still: 5,
  beats: [
    { at: 0, say: 'Rings open out from the far end of a tunnel, each a little larger than the last.' },
    { at: 6, say: 'The ink gathers on one side, where the rings close up into a wall.' },
    { at: 12, say: 'One thread winds out past them, once round for every six rings.' },
  ],

  draw(s, t) {
    const gone = (ROUND * t) / 18;
    const disc = ([x, y], r, style) => s.shape((pen) => pen.arc(x, y, r, 0, 2 * Math.PI), style);

    for (let k = RINGS; k >= 0; k -= 1) {
      const near = k + (gone % 1);
      const r = radius(near);
      const [x, y] = middle(r);
      disc([x, y], r, { fill: 'ink' });
      // A hair of a line keeps the rings apart where they have closed up.
      disc([x, y], r, { stroke: s.tint(0.7), w: Math.min(1.3, r / 50) });
      // The paper inside is pushed towards the light, and dims with distance.
      const inside = lerp(r / GROWTH, r, 0.45);
      const push = 0.9 * (r - inside);
      disc([x - 0.94 * push, y + 0.34 * push], inside, { fill: s.tint(0.5 * (1 - clamp(near / 14))) });
    }

    const thread = (k, side) => {
      const r = radius(k);
      const [x, y] = middle(r);
      const a = (2 * Math.PI * (k - gone)) / ROUND;
      return [x + r * (1 + side) * Math.cos(a), y + r * (1 + side) * Math.sin(a)];
    };
    // One long tapering shape, in curves that carry on through every join.
    const wind = (half, ink) => s.shape((pen) => {
      pen.moveTo(...thread(0, -half));
      for (const [from, step, side] of [[0, 0.4, -half], [RINGS, -0.4, half]]) {
        for (let n = 0; n < RINGS / 0.4; n += 1) {
          const ends = [n, n + 1].map((m) => from + m * step);
          const [a, b] = ends.map((k) => thread(k, side));
          const [da, db] = ends.map((k) => [thread(k - 0.01, side), thread(k + 0.01, side)].reduce((p, q) => [q[0] - p[0], q[1] - p[1]]).map((v) => (v * step) / 0.06));
          if (!n) pen.lineTo(...a);
          pen.bezierCurveTo(a[0] + da[0], a[1] + da[1], b[0] - db[0], b[1] - db[1], ...b);
        }
      }
      pen.closePath();
    }, { fill: ink });
    wind(0.072, 'paper');
    wind(0.042, 'muted');
    disc([414, 172], 10, { fill: 'ink' });
  },
};
