import { W, box, clamp, lerp, move, random } from '../geometry.js';

/**
 * Sample-based quantum diagonalisation, computed for the smallest model of an
 * atom on a metal: one orbital each, two electrons, four qubits. The grain is
 * its true ground state read through a 7% chance of error on every qubit. Only
 * a reading with one electron of each spin can be right, and those four leave a
 * 4 × 4 matrix whose eigenvalues are the levels. None of this is the team's data.
 */
const [ATOM, REPULSION, HOP, FLIP] = [-1.2, 3, -0.8, 0.07];
const SMALL = [
  [0, HOP, HOP, 0],
  [HOP, ATOM, 0, HOP],
  [HOP, 0, ATOM, HOP],
  [0, HOP, HOP, 2 * ATOM + REPULSION],
];
// Spin up on the first two qubits, spin down on the last two, atom before
// metal. They are in order of how many electrons there are, so the four that
// can be right, 6 to 9, stand together in the middle.
const READINGS = '0000 0001 0010 0100 1000 0011 0101 0110 1001 1010 1100 0111 1011 1101 1110 1111'.split(' ');
const RIGHT = [6, 7, 8, 9];

/** `a` seen from axes turned by `angle` in the plane of p and q, and `v` turned with it. */
function turn(a, v, [p, q, angle]) {
  const [c, d] = [Math.cos(angle), Math.sin(angle)];
  for (const row of [...a, ...v]) [row[p], row[q]] = [c * row[p] - d * row[q], d * row[p] + c * row[q]];
  for (let k = 0; k < 4; k += 1) [a[p][k], a[q][k]] = [c * a[p][k] - d * a[q][k], d * a[p][k] + c * a[q][k]];
}

/** Jacobi: turn pairs of axes until nothing is left off the diagonal, highest level first. */
function solve() {
  const a = SMALL.map((row) => [...row]);
  const v = SMALL.map((row, r) => row.map((_, c) => Number(r === c)));
  const turns = [];
  for (let sweep = 0; sweep < 5; sweep += 1) {
    for (const [p, q] of [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]) {
      turns.push([p, q, 0.5 * Math.atan2(-2 * a[p][q], a[p][p] - a[q][q])]);
      turn(a, v, turns.at(-1));
    }
  }
  return { turns, levels: a.map((row, k) => row[k]), weights: v.map((row) => row[3] ** 2) };
}
const { turns, levels, weights } = solve();

/** The chance of each reading: the ground state's, with every bit able to flip. */
const seen = READINGS.map((string) => RIGHT.reduce((sum, from, k) => {
  const wrong = [...string].filter((bit, q) => bit !== READINGS[from][q]).length;
  return sum + weights[k] * FLIP ** wrong * (1 - FLIP) ** (4 - wrong);
}, 0));

const PITCH = W / READINGS.length;
const middle = (k) => PITCH * (k + 0.5);

// The sieve and its rows of holes, the rows of the matrix, the scale of the levels.
const [TOP, FOOT] = [132, 226];
const HOLES = [148, 168, 190, 210];
const row = (k) => 256 + 38 * k;
const height = (energy) => 292 - 33.3 * energy;
const GROUND = height(levels[3]);

// When the sieve opens, how long it would take to empty and how fast grain
// falls; then where the matrix catches it and when it lets it go.
const [OPENS, EMPTIES, SPEED] = [4.5, 24, 150];
const [CATCH, RELEASE] = [238, 9.8];

/**
 * About a thousand grains. The area of a heap is the chance of its reading, and
 * its edges lean on the heaps beside it.
 */
function pour() {
  const any = random(7);
  const lip = (k) => (seen[k - 1] && seen[k] ? 2 / (1 / seen[k - 1] + 1 / seen[k]) : 0);
  return seen.flatMap((share, k) => {
    const [l, r] = [lip(k), lip(k + 1)];
    const over = (u) => 400 * (lerp(l, r, u) + 6 * (share - (l + r) / 2) * u * (1 - u));
    const grains = [];
    // Steps of the golden ratio pack evenly however the heap is shaped.
    for (let n = 0; n < 350; n += 1) {
      const [u, y] = [(0.618034 * n + 0.3 * k) % 1, 0.4 * n];
      if (y < over(u)) grains.push({ k, x: PITCH * (k + u), tall: over(u), high: y / over(u), lean: 2.4 * (any() - 0.5), late: 0.12 * any() });
    }
    grains.sort((a, b) => a.high - b.high);
    return grains.map((grain, n) => ({ ...grain, order: (n + 0.5) / grains.length }));
  });
}

/** Where a grain is at `t`, and roughly how long it has left to fall. */
function place({ k, x, tall, high, late, order }, t) {
  if (!RIGHT.includes(k) || t < OPENS) {
    const left = Math.max(0, 0.6 + 2.9 * high + late - t);
    return [x, TOP - 2 - tall * high - 500 * left ** 2, left];
  }
  const since = t - OPENS - EMPTIES * order;
  if (since < 0) {
    // The heap sinks as it empties, and its foot runs into the slot.
    const sunk = tall * Math.max(0, high - (t - OPENS) / EMPTIES);
    return [lerp(middle(k), x, clamp(sunk / 9)), TOP - 2 - sunk, 0];
  }
  let [across, y] = [middle(k), TOP + SPEED * since];
  if (y > CATCH && RELEASE - OPENS - EMPTIES * order > (CATCH - TOP) / SPEED) {
    // The matrix keeps whatever reaches it until it opens, then lets it go in a shower.
    [across, y] = [x, CATCH + SPEED * (t - RELEASE - 3 * (high + late))];
    if (y < CATCH) return null;
  }
  // It comes to rest in the same place in a second heap, on the ground state.
  const rest = GROUND - 4 - tall * high;
  return y < rest ? [lerp(x, across, clamp((rest - y) / 16)), y, 0.12] : [x, rest, 0];
}

export default {
  id: 'samples-to-levels',
  seconds: 17,
  still: 13,
  beats: [
    { at: 0, say: 'Four qubits have sixteen possible readings, one to a column. Repeat, and they pile up like grain.' },
    { at: 3.9, say: 'Only four have one electron of each spin, a hole above the line and a hole below. Those fall through.' },
    { at: 5.6, say: 'Those four strings make a small matrix, small enough for an ordinary computer.' },
    { at: 7.6, say: 'Turn the matrix until only its diagonal is left, and it opens into energy levels.' },
    { at: 10.6, say: 'The lowest is the ground state. Whatever stayed behind on the sieve was a misreading.' },
  ],

  setup: () => ({ seen, levels, weights, grains: pour() }),

  draw(s, t, { grains }) {
    const on = 1 - move(t, 16, 1);
    const open = move(t, 3.9, 0.9) * on;
    const flat = move(t, 9.7, 1);

    // The matrix as it looks from axes turned part of the way. Every angle
    // grows together, so it is a true rotation throughout and its levels never change.
    const a = SMALL.map((r) => [...r]);
    for (const [p, q, angle] of turns) turn(a, [], [p, q, angle * move(t, 7.4, 2.2)]);
    // A block's area is the size of the number, and it is hollow where that is above zero.
    const block = (l, y, r, foot, value, alpha) => s.shape((pen) => pen.rect(l, y, r - l, foot - y), { fill: value < 0 ? 'ink' : 'paper', stroke: 'ink', w: 2.6, join: 'miter', alpha });

    for (const energy of levels) s.line([[-8, height(energy)], [W + 8, height(energy)]], { stroke: 'faint', w: 1.2 });
    s.fill(box(236, FOOT, 168, 180), 'paper', { alpha: move(t, 5, 0.6) * (1 - flat) });
    a.forEach((values, k) => {
      const y = lerp(row(k), height(levels[k]), flat);
      values.forEach((value, c) => {
        const half = 12 * Math.sqrt(Math.abs(value)) * move(t, 5.6 + 0.12 * (k + c), 0.6);
        const x = middle(RIGHT[c]);
        if (c !== k) {
          if (!flat) block(x - half, y - half, x + half, y + half, value, clamp(half));
          return;
        }
        // Each block on the diagonal opens into a level, and the last into the ground.
        const [l, r, deep] = [lerp(x - half, -8, flat), lerp(x + half, W + 8, flat), lerp(half, 0, flat)];
        if (k < 3) s.wash(box(l, y, r - l, 34), [[0, y], s.tint(0.2 + 0.1 * k)], [[0, y + 34], 'paper'], { alpha: flat * on });
        block(l, y - deep, r, y + lerp(half, k < 3 ? 0 : 50, flat), value, clamp(half) * on);
        if (k === 3) s.line([[l, y - deep], [r, y - deep]], { stroke: 'seal', w: 5, cap: 'butt', alpha: flat * on });
      });
    });

    // A grain is a short stroke, lying as it fell, or upright while it falls.
    const strokes = (passes) => grains.flatMap((grain) => {
      const [x, y, left] = (RIGHT.includes(grain.k) === passes && place(grain, t)) || [0, -99];
      if (y < -12) return [];
      const [tilt, long] = left ? [Math.PI / 2, 1.6 + 8 * left] : [grain.lean, 1.6];
      const [dx, dy] = [long * Math.cos(tilt), long * Math.sin(tilt)];
      return [[[x - dx, y - dy], [x + dx, y + dy]]];
    });
    // The card: a column for each reading, with a hole for each electron.
    const punched = (columns, ink) => {
      for (const k of columns) [...READINGS[k]].forEach((bit, q) => s.dot([middle(k), HOLES[q]], bit === '1' ? 6.6 : 1.4, ink));
    };
    s.lines(strokes(false), { stroke: s.mix('ink', 'paper', 0.6 * open), w: 3, alpha: on });
    s.fill(box(-8, TOP, W + 16, FOOT - TOP));
    punched(READINGS.keys(), 'paper');
    s.line([[-8, 179], [W + 8, 179]], { stroke: 'paper', w: 1.2, alpha: 0.5 });
    // Four slots open, and what was light in them is dark.
    if (open > 0) for (const k of RIGHT) s.fill(box(middle(k) - 12, TOP - 1, 24, (FOOT - TOP + 2) * open), 'paper');
    const right = strokes(true);
    s.lines(right, { stroke: 'paper', w: 5.4, alpha: flat * on });
    s.lines(right, { w: 3, alpha: on });
    s.group({ clip: box(240, TOP - 1, 160, (FOOT - TOP + 2) * open) }, () => punched(RIGHT, 'ink'));

    s.text('misread', 24, TOP - 24, { fill: 'muted', alpha: move(t, 4.4, 0.8) * on });
    s.text('ground state', W - 24, GROUND - 11, { anchor: 'end', fill: 'seal', alpha: move(t, 10.6, 0.8) * on });
  },
};
