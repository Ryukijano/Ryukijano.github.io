import { along, between, box, clamp, curve, distance, lerp, move, random } from '../geometry.js';

/**
 * A boat has to call at eleven islands once each and come home. Its route is
 * untangled by a real 2-opt search: of every pair of legs, swap the ends of the
 * two that save the most, and stop when no swap helps. Checked apart from this
 * file, by trying all 10!/2 loops: the last one is the shortest there is. It is
 * not the Hopfield network of the paper.
 */

// Across, down, width, height, and pines. An island with no pines is a mountain.
const ISLANDS = [
  [80, 112, 58, 27, 0], [178, 80, 40, 9, 1], [262, 142, 54, 12, 2], [358, 86, 66, 34, 0], [464, 72, 36, 8, 1], [566, 106, 62, 24, 0],
  [534, 198, 54, 12, 2], [414, 188, 42, 9, 1], [506, 308, 144, 64, 0], [312, 304, 66, 14, 3], [122, 270, 164, 98, 0],
];
// A tangled start, home first.
const START = [10, 6, 0, 8, 1, 7, 3, 2, 5, 9, 4];
const LOOPS = 1814400;

const [FIRST, SWAP, SAIL] = [3.4, 1.2, 10.8];
const SEA = box(24, 24, 592, 322);

const legs = (tour) => tour.map((a, k) => [ISLANDS[a], ISLANDS[tour[(k + 1) % tour.length]]]);
const long = (pairs) => pairs.reduce((sum, [a, b]) => sum + distance(a, b), 0);

/** Every tour on the way down, each with the two legs that are swapped next. */
export function untangle(tour) {
  const steps = [];
  for (let now = tour; now; ) {
    let best = { saved: 1e-9 };
    for (let i = 0; i < now.length - 1; i += 1) {
      for (let j = i + 2; j < now.length; j += 1) {
        const next = [...now.slice(0, i + 1), ...now.slice(i + 1, j + 1).reverse(), ...now.slice(j + 1)];
        const saved = long(legs(now)) - long(legs(next));
        if (saved > best.saved) best = { saved, i, j, next };
      }
    }
    steps.push({ tour: now, legs: legs(now), i: best.i, j: best.j });
    now = best.next;
  }
  return steps;
}

/** One island side on: its outline, the light cut into its slopes, its pines, the water round it. */
function island([x, y, w, h, pines], seed) {
  const r = random(seed);
  const peaks = pines
    ? [[-0.15, 1, 0.6], [0.25, 0.75, 0.35]]
    : [[0.06 * r() - 0.05, 1, 0.17], [0.24 + 0.05 * r(), 0.45 + 0.2 * r(), 0.12], [-0.28 - 0.04 * r(), 0.3 + 0.2 * r(), 0.1]];
  const rise = (u) => h * Math.min(1, (0.5 - Math.abs(u)) * 7) * Math.max(...peaks.map(([at, top, wide]) => top * Math.exp(-Math.abs(u - at) / wide)));
  const body = [
    ...curve((u) => [x + w * u, y - rise(u)], -0.5, 0.5, 40),
    ...curve((u) => [x + w * u, y + (0.07 * w + 2) * Math.sqrt(Math.max(0, 1 - 4 * u * u)) + Math.sin(17 * u + seed)], 0.5, -0.5, 16),
  ];
  const cuts = pines ? [] : peaks.flatMap(([at, top, wide]) => {
    const count = Math.round((h * top) / 9) + 1;
    return Array.from({ length: count }, (_, k) => {
      const side = lerp(-1, 0.55, count > 1 ? k / (count - 1) : 0);
      const reach = (0.35 + 0.55 * r()) * (side > 0 ? 0.6 : 1);
      return curve((v) => {
        const u = at + side * wide * v * 1.5;
        return [x + w * u, lerp(y - h * top * Math.exp(-Math.abs(side) * 1.5 * v), y + 3, 0.62 * v)];
      }, 0.1, 0.1 + reach, 6);
    });
  });
  const trees = Array.from({ length: pines }, (_, k) => {
    const u = lerp(-0.2, 0.25, pines > 1 ? k / (pines - 1) : 0.2);
    const [foot, size, lean] = [[x + w * u, y - rise(u) + 2], 17 + 9 * r(), 8 * (r() - 0.5)];
    const pads = Array.from({ length: 4 }, (_, n) => [foot[0] + (lean * (n + 1)) / 4 + (n % 2 ? -1 : 1) * (6 - 1.6 * n) * (0.7 + 0.6 * r()), foot[1] - size * (0.42 + 0.2 * n), 9.5 - 1.5 * n]);
    return { trunk: curve((v) => [foot[0] + lean * v + 2.4 * Math.sin(5 * v), foot[1] - size * v], 0, 1, 8), pads };
  });
  const ripples = [4, 8.5, 14, 21].map((off) => curve((a) => [x + (w / 2 + off * 1.5) * Math.cos(a), y + 2 + (0.07 * w + 2 + off * 0.8) * Math.sin(a)], -0.25, Math.PI + 0.25, 40));
  return { y, body, cuts, trees, ripples };
}

/** A trader under one square sail, alike from either side so that it never has to turn. */
function boat(s, [x, y], tilt, alpha) {
  s.group({ at: [x, y - 2], turn: tilt, alpha }, () => {
    s.line([[0, -8], [0, -44]], { w: 2 });
    s.shape((pen) => {
      pen.moveTo(-12, -39);
      pen.lineTo(12, -39);
      pen.quadraticCurveTo(16.5, -22, 13.5, -8);
      pen.lineTo(-13.5, -8);
      pen.quadraticCurveTo(-16.5, -22, -12, -39);
      pen.closePath();
    }, { fill: 'paper', stroke: 'ink', w: 1.8 });
    s.lines([-7, 0, 7].map((u) => [[u, -38], [u * 1.12, -9]]), { w: 1 });
    s.shape((pen) => {
      pen.moveTo(-23, -10);
      pen.quadraticCurveTo(0, -1, 23, -10);
      pen.quadraticCurveTo(15, 7, 0, 7);
      pen.quadraticCurveTo(-15, 7, -23, -10);
      pen.closePath();
    }, { fill: 'ink', stroke: 'paper', w: 1.2 });
  });
}

export default {
  id: 'hopfield-tour',
  seconds: 16,
  still: 12.5,
  beats: [
    { at: 0, say: 'Eleven islands, and one boat that must call at each of them once and come home.' },
    { at: FIRST, say: 'Its route is a tangle. Take two legs, swap their ends, and keep the swap that saves the most.' },
    { at: 6.6, say: 'Swap by swap it gets shorter. The line below is the same route, pulled straight.' },
    { at: SAIL, say: 'Now no swap helps. Of the 1,814,400 ways round, this is the shortest.' },
  ],

  setup: () => ({ steps: untangle(START), islands: ISLANDS.map(island).sort((a, b) => a.y - b.y) }),

  draw(s, t, { steps, islands }) {
    const on = 1 - move(t, 15, 0.9);
    s.wash(SEA, [[320, 24], s.mix('paper', 'muted', 0.72)], [[320, 300], s.mix('paper', 'muted', 0.08)]);
    s.group({ clip: SEA }, () => {
      for (const { ripples } of islands) ripples.forEach((line, k) => s.line(line, { w: 1.2, alpha: [0.8, 0.6, 0.42, 0.28][k] }));
    });

    // The two legs being swapped trade ends; the rest stay where they are.
    const turn = clamp((t - FIRST) / SWAP, 0, steps.length - 1);
    const { legs: now, i, j } = steps[Math.floor(turn)];
    const p = move(turn % 1, 0.1, 0.8);
    const route = now.map(([a, b], k) => (k === i ? [a, between(b, now[j][0], p)] : k === j ? [between(a, now[i][1], p), b] : [a, b]));
    const drawn = move(t, 0.6, 2.4) * route.length;
    route.forEach((leg, k) => {
      // Each leg is laid over the ones before it, like string.
      s.line(leg, { p: clamp(drawn - k), stroke: 'paper', w: 7, alpha: on });
      s.line(leg, { p: clamp(drawn - k), stroke: 'seal', w: 3, alpha: on });
    });

    // Once the route is settled the boat sets out along it.
    const loop = [...steps.at(-1).legs.map(([a]) => a), ISLANDS[START[0]]];
    const tilt = 0.035 * Math.sin((2 * Math.PI * t) / 3.2);
    boat(s, along(loop, 0.08 + 0.072 * Math.max(0, t - SAIL)), tilt, on);
    boat(s, along(loop, 0.08), tilt, 1 - on);

    for (const { body, cuts, trees } of islands) {
      s.fill(body);
      cuts.forEach((line) => s.line(line, { stroke: 'paper', w: 1.3 }));
      for (const { trunk, pads } of trees) {
        s.line(trunk, { w: 2.2 });
        for (const [x, y, wide] of pads) s.shape((pen) => pen.ellipse(x, y, wide, 3.3, -0.06, 0, 2 * Math.PI), { fill: 'ink' });
      }
    }

    // The route pulled straight, with a knot for every island.
    let x = 24;
    route.forEach((leg, k) => {
      const next = x + (592 * long([leg])) / long(steps[0].legs);
      s.line([[x, 375], [next, 375]], { p: clamp(drawn - k), stroke: 'seal', w: 3, alpha: on });
      if (drawn > k) s.dot([x, 375], 4.2, 'paper', { stroke: 'seal', w: 2, alpha: on });
      x = next;
    });
    if (drawn >= route.length) s.dot([x, 375], 4.2, 'paper', { stroke: 'seal', w: 2, alpha: on });
    s.text(`shortest of ${LOOPS.toLocaleString('en-GB')}`, 616, 382, { anchor: 'end', fill: 'seal', alpha: move(t, SAIL, 0.8) * on });
  },
};
