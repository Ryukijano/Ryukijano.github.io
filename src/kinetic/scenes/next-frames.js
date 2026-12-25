import { between, box, clamp, curve, lerp, move, random } from '../geometry.js';

/**
 * FET-VAE, the model in the thesis. Each frame of a stitch becomes one code:
 * 128 numbers for content, 64 for motion and 3 for the gesture, one square
 * each. A Transformer looks back over the codes and writes the next, and a
 * decoder draws what it says. Only those sizes are the model's; the stitch and
 * the values in the codes are drawn.
 */
const [SEEN, COUNT] = [3, 6];
const [WIDE, TALL, TOP] = [92, 208, 52];
const [CELL, CODE] = [3.4, TOP + TALL + 11];
const across = (k) => 24 + 100 * k;
const starts = [0.5, 1.9, 3.3, 5.2, 7.6, 10];

// One frame, in its own measure: a slit in layered tissue, and a needle that turns about it.
const [MID, SKIN, ROUND] = [46, 122, 34];
const SPAN = 2.8;
const turned = (pose) => (-6 + 48 * pose) * (Math.PI / 180);
const on = (angle, far = ROUND) => [MID + far * Math.cos(angle), SKIN + far * Math.sin(angle)];

const lip = (x, deep) => SKIN + deep - 5.5 * Math.exp(-(((Math.abs(x - MID) - 15) / 12) ** 2) - deep / 16);
const surface = (deep, from, to, n) => curve((x) => [x, lip(x, deep) + 13 * Math.exp(-(((x - MID) / 9) ** 2) - Math.max(0, deep - 23) / 14)], from, to, n);
const TISSUE = [
  ...curve((x) => [x, lip(x, 0)], -4, MID - 6, 14), [MID - 2.4, SKIN + 9], [MID, SKIN + 25], [MID + 2.4, SKIN + 9],
  ...curve((x) => [x, lip(x, 0)], MID + 6, WIDE + 4, 14), [WIDE + 4, TALL + 4], [-4, TALL + 4],
];
const LAYERS = [
  ...[8, 15, 23].flatMap((deep, n) => [surface(deep, 0, MID - 9 + 1.5 * n, 10), surface(deep, MID + 9 - 1.5 * n, WIDE, 10)]),
  ...[32, 43, 56, 71].map((deep) => surface(deep, 0, WIDE, 24)),
];

/** The needle, a crescent from its blunt end to its point. */
function needle(pose) {
  const side = (sign) => curve((v) => on(turned(pose) - SPAN * (1 - v), ROUND + sign * 3 * Math.min(1, (1 - v) * 3.2) ** 0.8), 0, 1, 26);
  return [...side(1), ...side(-1).reverse()];
}

/** The thread runs back along the hole the needle made, and then away. */
function thread(pose) {
  const tail = turned(pose) - SPAN;
  const inside = tail > -0.08 ? curve(on, tail, -0.08, 12) : [];
  const [x, y] = on(Math.min(tail, -0.08));
  const free = curve((v) => {
    const u = 1 - v;
    return [u ** 3 * x + 3 * u * u * v * (x + 3) + 3 * u * v * v * (WIDE - 26) + v ** 3 * (WIDE + 5), u ** 3 * y + 3 * u * u * v * (y - 52) + 3 * u * v * v * 58 + v ** 3 * 24];
  }, 0, 1, 20);
  return [...inside, ...free];
}

/** Where the jaws meet, and how far open: on the blunt end, then across to the point to pull it out. */
function grip(pose) {
  const push = on(turned(Math.min(pose, 3)) - SPAN + 0.25);
  const air = [40, 92];
  if (pose <= 3) return [push, 0];
  return pose <= 4 ? [between(push, air, pose - 3), pose - 3] : [between(air, on(turned(pose) - 0.24), pose - 4), 5 - pose];
}

function driver(s, pose, ink) {
  const [tip, open] = grip(pose);
  const lean = Math.atan2(56 - tip[0], tip[1] - 8);
  s.group({ at: tip, turn: lean }, () => {
    s.group({ at: [0, -29], turn: (0.62 - lean) * 0.35 - lean * 0.6 }, () => {
      const shaft = box(-5.5, -150, 11, 150);
      s.line(shaft, { close: true, stroke: 'paper', w: 3 });
      s.fill(shaft, ink);
    });
    for (const side of [-1, 1]) {
      s.group({ at: [0, -29], turn: -side * (0.05 + 0.36 * open) }, () => {
        const jaw = [[-4.5, 0], [4.5, 0], [2.4, 32], [-1.6, 32]].map(([x, y]) => [side * x, y]);
        s.line(jaw, { close: true, stroke: 'paper', w: 2.6 });
        s.fill(jaw, ink);
      });
    }
    s.dot([0, -29], 7, ink, { stroke: 'paper', w: 1.6 });
  });
}

/** The stitch at one moment. Whatever is under the skin is cut out of the ink. */
function stitch(s, pose, ink, sky) {
  s.wash(box(0, 0, WIDE, SKIN + 28), [[0, 0], sky], [[0, SKIN], 'paper']);
  s.fill(TISSUE, ink);
  for (const line of LAYERS) s.line(line, { stroke: 'paper', w: 1.1 });
  const [arc, string] = [needle(pose), thread(pose)];
  s.line(string, { stroke: ink, w: 1.4 });
  s.fill(arc, ink);
  s.group({ clip: TISSUE }, () => {
    s.line(string, { stroke: 'paper', w: 1.4 });
    s.line(arc, { close: true, stroke: ink, w: 5 });
    s.fill(arc, 'paper');
  });
  driver(s, pose, ink);
}

/** The code of frame `k`: across, down and size, for 128, 64 and 3 numbers. */
function code(k) {
  const r = random(4);
  // The scene stays the same, the motion does not, and the gesture hands over.
  const content = Array.from({ length: 128 }, (_, n) => [n % 16, n >> 4, 0.5 + 0.45 * Math.sin(n * 0.73) * Math.cos((n % 16) / 2) + 0.5 * (r() - 0.5)]);
  const motion = Array.from({ length: 64 }, (_, n) => [17 + (n % 8), n >> 3, 0.5 + 0.5 * Math.sin((n % 8) * 0.8 + (n >> 3) / 2 - 1.15 * k)]);
  const gesture = [1 - k / 4, 1 - Math.abs(k - 3) / 2, (k - 3) / 2].map((v, n) => [26, 1 + 3 * n, v]);
  return [...content, ...motion, ...gesture].map(([x, y, v]) => [across(k) + (x + 0.5) * CELL, CODE + (y + 0.5) * CELL, CELL * (0.11 + 0.36 * clamp(v))]);
}

/** The threads by which code `k` looks back at the ones before it. */
const looks = (k) => Array.from({ length: k }, (_, j) => {
  const [from, to] = [across(j) + 68 - 6 * (k - j), across(k) + 12 + 6 * (k - j)];
  return curve((a) => [lerp(from, to, (1 - Math.cos(a)) / 2), CODE + 32 + (8 + 11.5 * (k - j)) * Math.sin(a)], 0, Math.PI, 36);
});

export default {
  id: 'next-frames',
  seconds: 16,
  still: 14,
  small: { at: [0, -14] },
  beats: [
    { at: 0, say: 'A curved needle passes through tissue. The model is shown three frames of it.' },
    { at: 1.6, say: 'Each frame is boiled down to a code: 128 numbers for content, 64 for motion, 3 for the gesture.' },
    { at: starts[3], say: 'A Transformer looks back over every code so far, and writes the next one.' },
    { at: starts[4], say: 'The new code is turned back into a picture. Then it looks back again, guesses and all.' },
    { at: 12.5, say: 'Three frames seen, and three guessed.' },
  ],

  setup: () => Array.from({ length: COUNT }, (_, k) => ({ code: code(k), looks: k < SEEN ? [] : looks(k) })),

  draw(s, t, frames) {
    const on = 1 - move(t, 15, 0.9);
    frames.forEach(({ code: cells, looks: back }, k) => {
      const told = k >= SEEN;
      const ink = told ? 'seal' : 'ink';
      const at = starts[k] + (told ? 1.3 : 0);
      const shown = move(t, at, 0.5) * on;
      const frame = box(across(k), TOP, WIDE, TALL);

      for (const line of back) {
        s.line(line, { stroke: 'faint', w: 1.2 });
        s.line(line, { p: move(t, starts[k], 1.1), w: 1.4, alpha: on });
      }
      s.group({ at: [across(k), TOP], clip: box(0, 0, WIDE, TALL) }, () => {
        s.line(TISSUE, { stroke: 'faint', w: 1.2 });
        // Each frame takes up the needle where the last one left it.
        const pose = lerp(Math.max(-0.3, k - 1), k, move(t, at + 0.1, 1.1));
        s.group({ alpha: shown }, () => stitch(s, pose, ink, s.mix('paper', told ? 'seal' : 'muted', 0.62)));
      });
      s.line(frame, { close: true, stroke: s.mix('faint', ink, shown), w: 2, join: 'miter' });

      const written = move(t, starts[k] + (told ? 0.8 : 1.1), 0.6) * 27;
      const cell = cells.filter((_, n) => (cells[n][0] - across(k)) / CELL < written);
      s.shape((pen) => cell.forEach(([x, y, half]) => pen.rect(x - half, y - half, 2 * half, 2 * half)), { fill: ink, alpha: on });
    });
    s.text('seen', across(0), 41, { fill: s.mix('faint', 'ink', move(t, 0.3, 0.6) * on) });
    s.text('guessed', across(SEEN), 41, { fill: s.mix('faint', 'seal', move(t, starts[SEEN], 0.8) * on) });
  },
};
