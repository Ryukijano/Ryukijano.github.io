import { H, clamp, lerp, move } from '../geometry.js';

/**
 * Two walkers on a line, both worked out exactly. The left one tosses a coin at
 * every step. The right one carries a quantum coin, which is turned rather than
 * tossed, so its paths can add up and cancel. Each row is where the walker
 * might be after one more step.
 */
const STEPS = 44;
const HALF = 137;
const ROW = 6.6;
const TOP = 72;
/** How tall a certainty stands. The first rows are nearly that sure, so they are cut to fit under the names. */
const CERTAIN = 118;

/** Chances after each step, for a coin turned by `angle` (45° is the Hadamard coin). */
function quantum(angle) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  // Amplitudes for heads and tails at every place, real and imaginary parts.
  let now = new Map([[0, [Math.SQRT1_2, 0, 0, Math.SQRT1_2]]]);
  const rows = [];
  for (let step = 0; step <= STEPS; step += 1) {
    rows.push(new Map([...now].map(([x, [a, b, d, e]]) => [x, a * a + b * b + d * d + e * e])));
    const next = new Map();
    const add = (x, at, re, im) => {
      if (!next.has(x)) next.set(x, [0, 0, 0, 0]);
      next.get(x)[at] += re;
      next.get(x)[at + 1] += im;
    };
    for (const [x, [a, b, d, e]] of now) {
      add(x - 1, 0, c * a + s * d, c * b + s * e);
      add(x + 1, 2, s * a - c * d, s * b - c * e);
    }
    now = next;
  }
  return rows;
}

function coin() {
  let now = new Map([[0, 1]]);
  const rows = [];
  for (let step = 0; step <= STEPS; step += 1) {
    rows.push(now);
    const next = new Map();
    for (const [x, p] of now) for (const to of [x - 1, x + 1]) next.set(to, (next.get(to) ?? 0) + p / 2);
    now = next;
  }
  return rows;
}

export const spread = (row) => Math.sqrt([...row].reduce((sum, [x, p]) => sum + p * x * x, 0));

const place = (x) => (x * HALF) / STEPS;

/**
 * One row's outline. After an even number of steps a walker can only be an even
 * number of places from home, so the places in between are left out.
 */
function ridge(row, step, middle) {
  const y = TOP + ROW * step;
  const points = [[middle - HALF, y]];
  for (let x = -step - 2; x <= step + 2; x += 2) {
    if (Math.abs(x) < STEPS) points.push([middle + place(x), Math.max(4, y - CERTAIN * (row.get(x) ?? 0))]);
  }
  points.push([middle + HALF, y]);
  return points;
}

export default {
  id: 'quantum-walk',
  seconds: 15,
  still: 12.4,
  beats: [
    { at: 0, say: 'Two walkers start in the middle of a line. Time runs down the page.' },
    { at: 2, say: 'The left one tosses a coin at every step, and mostly stays near home.' },
    { at: 4.6, say: 'The right one turns a quantum coin, and its paths mostly cancel in the middle.' },
    { at: 9.4, say: 'One spreads with the square root of time, the other with time itself.' },
  ],
  knobs: [{ id: 'coin', label: 'Quantum coin', min: 15, max: 75, step: 1, value: 45, unit: '°' }],

  setup: ({ coin: degrees }) => {
    const walks = [coin(), quantum((degrees * Math.PI) / 180)];
    return walks.map((rows, k) => {
      const middle = k ? 480 : 160;
      return { middle, ridges: rows.map((row, step) => ridge(row, step, middle)), spreads: rows.map(spread) };
    });
  },

  draw(s, t, walks) {
    const on = 1 - move(t, 14, 1);
    const reached = clamp((t - 0.8) / 8) * STEPS;
    const last = move(t, 9.4, 1.4);

    walks.forEach(({ middle, ridges, spreads }, k) => {
      ridges.forEach((points, step) => {
        const here = clamp(reached - step + 1) * on;
        if (here <= 0 || step === 0) return;
        // A row rises from its own base line, over the rows behind it.
        const base = TOP + ROW * step;
        const risen = points.map(([x, y]) => [x, lerp(base, y, here)]);
        s.fill(risen, s.tint(lerp(0.5, 0.05, (step / STEPS) ** 0.7) * here));
        s.line(risen, { stroke: s.mix('paper', 'ink', here), w: 1.5 });
      });

      // How far from home a walker typically is, once every row is down.
      const edge = (sign) => spreads.map((far, step) => [middle + sign * place(far), TOP + ROW * step + 3]);
      if (last > 0) for (const sign of [-1, 1]) s.line(edge(sign), { p: last, stroke: 'seal', w: 2.4, alpha: on });
      s.dot([middle, TOP - 2], 5, s.mix('faint', 'ink', on), { alpha: 1 - clamp(reached) * on });
      s.text(k ? 'quantum' : 'coin toss', middle - HALF, 58, { fill: s.mix('faint', 'ink', move(t, k ? 0.5 : 0.2, 0.8) * on) });
      s.text(`±${spreads[STEPS].toFixed(1)} steps`, middle, H - 10, { anchor: 'middle', fill: 'seal', alpha: move(t, 10.4, 0.8) * on });
    });
  },
};
