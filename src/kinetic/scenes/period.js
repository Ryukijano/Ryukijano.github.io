import { H, W, box, clamp, curve, ease, lerp, move } from '../geometry.js';

/**
 * Shor's algorithm for 15, worked exactly, as a viaduct in two tiers. Above are
 * the powers of the base modulo 15, a window as tall as each remainder. Below
 * is the chance of each reading of an eight-qubit register after the inverse
 * Fourier transform. Neither is the count from the competition run.
 */
const NUMBER = 15;
const READINGS = 256;

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/**
 * The register holds every x at once, and each value of the power keeps one x
 * in every `period`, so a reading's chance is the square of that comb's
 * transform. Row m is the chance with only the first m teeth added in.
 */
function combs(period) {
  const teeth = READINGS / period;
  const rows = Array.from({ length: teeth }, () => []);
  for (let reading = 0; reading < READINGS; reading += 1) {
    let [re, im] = [0, 0];
    for (let m = 0; m < teeth; m += 1) {
      const angle = (2 * Math.PI * period * m * reading) / READINGS;
      re += Math.cos(angle);
      im += Math.sin(angle);
      rows[m].push((re * re + im * im) / ((m + 1) * READINGS));
    }
  }
  return rows;
}

// The viaduct, from its parapet down to the ground.
const [LEFT, RIGHT, TOP, SILL, SPRING, FLOOR] = [24, 616, 22, 156, 172, 352];
const PITCH = 24;
const PIER = 40;
const UNIT = 7.5;
const at = (reading) => LEFT + PIER / 2 + (600 * reading) / READINGS;
const STONE = [30, (FLOOR - SPRING) / 5];

export default {
  id: 'period',
  seconds: 16,
  still: 13.6,
  beats: [
    { at: 0, say: 'Multiply by the same number again and again, and keep only the remainder after dividing by 15.' },
    { at: 3.4, say: 'The remainders fall into a rhythm: the same few, in the same order, for ever.' },
    { at: 5, say: 'A quantum Fourier transform adds the whole rhythm up, and the chances gather into equal piers.' },
    { at: 9, say: 'There is one pier for each beat of the rhythm, so where they stand gives the period away.' },
    { at: 11.2, say: 'Two common divisors turn the period into the factors: 15 is 3 times 5.' },
  ],
  knobs: [{ id: 'base', label: 'Multiply by', min: 7, max: 11, step: 4, value: 7 }],

  setup: ({ base }) => {
    const powers = [1];
    while (powers.length < 24) powers.push((powers.at(-1) * base) % NUMBER);
    const period = powers.indexOf(1, 1);
    const middle = base ** (period / 2);
    return { powers, period, rows: combs(period), factors: [gcd(middle - 1, NUMBER), gcd(middle + 1, NUMBER)] };
  },

  draw(s, t, { powers, period, rows, factors }) {
    const on = 1 - move(t, 15, 1);
    const spots = Array.from({ length: period }, (_, k) => at((READINGS * k) / period));
    const [across, down] = [Math.min(...factors), Math.max(...factors)];
    const stones = RIGHT - across * STONE[0];

    s.wash(box(-8, -40, W + 16, H), [[0, 0], s.tint(0.42)], [[0, 300], 'paper']);

    // The piers. Every reading is a bar, and all but a few cancel to nothing.
    const added = lerp(1, rows.length, move(t, 5, 3.8) * on);
    const [low, high] = [Math.floor(added), Math.ceil(added)].map((m) => rows[m - 1]);
    const tall = (reading) => (FLOOR - SPRING) * period * lerp(low[reading], high[reading], added % 1);
    for (const x of spots) s.line(box(x - PIER / 2 + 1, SPRING, PIER - 2, FLOOR - SPRING), { close: true, stroke: 'faint', w: 1.2 });
    s.group({ clip: box(LEFT, SPRING - 2, RIGHT - LEFT, FLOOR - SPRING + 2) }, () => {
      s.shape((pen) => {
        for (let k = 0; k < READINGS; k += 1) if (tall(k) > 0.05) pen.rect(at(k) - PIER / 2, FLOOR - tall(k), PIER, tall(k));
      }, { fill: 'ink' });
    });

    // Once they reach the upper tier, arches spring from one to the next.
    const sprung = move(t, 8.6, 1) * (1 - move(t, 14.5, 0.6));
    spots.forEach((x, k) => {
      const [l, r] = [x + PIER / 2, k + 1 < period ? spots[k + 1] - PIER / 2 : stones];
      if (r - l < PIER) return;
      const [half, rise] = [(r - l) / 2, 52 * sprung];
      const vault = (out) => curve((a) => [l + half - (half + out) * Math.cos(a), SPRING + rise - (rise + out) * Math.sin(a)], 0, Math.PI, 40);
      s.fill([[l, SPRING - 1], ...vault(0), [r, SPRING - 1]]);
      s.line([[l - 6, FLOOR], ...vault(6), [r + 6, FLOOR]], { stroke: 'paper', w: 1.2, alpha: 0.5 * sprung });
    });

    // The upper tier: solid, with a window for each power.
    s.fill(box(LEFT, TOP, RIGHT - LEFT, SILL - TOP));
    s.fill(box(LEFT - 8, TOP, RIGHT - LEFT + 16, 8));
    s.fill(box(LEFT - 12, SILL, RIGHT - LEFT + 24, SPRING - SILL));
    s.lines([[[LEFT, TOP + 11.5], [RIGHT, TOP + 11.5]], [[LEFT - 12, SILL + 5], [RIGHT + 12, SILL + 5]]], { stroke: 'paper', w: 1.2, alpha: 0.5 });
    const beat = move(t, 3.4, 1.2) * on;
    powers.forEach((value, x) => {
      const lit = ease(clamp((t - 0.3 - 0.11 * x) / 0.7)) * on;
      const middle = LEFT + 20 + PITCH * x;
      const opening = (up) => (pen) => {
        pen.moveTo(middle - 8, SILL);
        pen.ellipse(middle, SILL - Math.max(0, up - 8), 8, Math.min(8, up), 0, Math.PI, 2 * Math.PI);
        pen.lineTo(middle + 8, SILL);
      };
      s.shape(opening(UNIT * value), { fill: s.tint(0.84) });
      if (lit > 0) s.shape(opening(UNIT * value * lit), { fill: s.mix('ink', 'paper', lerp(1, 0.45, Math.floor(x / period) % 2 ? beat : 0)) });
      if (x < period) s.text(value, middle, SILL - UNIT * value - 7, { size: 18, anchor: 'middle', fill: 'paper', alpha: lit });
    });

    // The pier that ends it: three stones across and five courses up.
    const [wide, laid] = [move(t, 11.2, 0.9), move(t, 12, 1.1)];
    for (let r = 0; r < down; r += 1) {
      for (let c = 0; c < across; c += 1) {
        const shown = clamp(wide * across - c) * clamp(1 + laid * (down - 1) - r) * on;
        const stone = box(stones + STONE[0] * c + 1.2, FLOOR - STONE[1] * (r + 1) + 1.2, STONE[0] - 2.4, STONE[1] - 2.4);
        s.line(stone, { close: true, stroke: 'faint', w: 1.2 });
        s.fill(stone, 'seal', { alpha: shown });
      }
    }

    s.line([[-8, FLOOR], [W + 8, FLOOR]], { w: 2.4 });
    const named = move(t, 8.8, 0.8) * on;
    spots.forEach((x, k) => s.text(['0', '1/4', '1/2', '3/4'][(4 * k) / period], x, H - 20, { anchor: 'middle', alpha: named }));
    s.text(`${across} × ${down}`, (stones + RIGHT) / 2, H - 20, { anchor: 'middle', fill: 'seal', alpha: move(t, 12.6, 0.7) * on });
  },
};
