import { H, W, clamp, hatch, lerp, random, ring } from '../geometry.js';
import { catFrom, paintCat } from '../cat.js';

/**
 * Four views of one cat, on a folding screen. A picture made by diffusion
 * starts as noise and is cleared a little at a time; here every small square
 * of the four has its own number, and all four are cleared by the same amount
 * at the same moment. What the squares make up at first is a soft lump, and
 * the ears, the tail and the face come out of it as the noise goes down.
 */
const [WIDE, TALL, EDGE, CELL] = [150, 296, 6, 4.6];
const [COLS, ROWS] = [30, 61];
const [UNIT, FLOOR] = [17.6, 252];
const CENTRE = [60, 65, 90, 85]; // where the middle of the cat stands, by view
const ORDER = [3, 0, 1, 2]; // its right side, its face, its left side, its back

/** Each square of each picture: is it cat, sharp and soft, and its own luck. */
function squares(seed) {
  const next = random(seed);
  return ORDER.map((side) => {
    const { body, soft, tail, thick } = catFrom(side);
    // Asked at the corners of the squares, one row of them at a time.
    const corners = (...shapes) => {
      const on = Array((COLS + 1) * (ROWS + 1)).fill(false);
      const rows = shapes.flatMap((shape) => hatch(shape.map(([x, y]) => [CENTRE[side] + x * UNIT - EDGE, FLOOR - y * UNIT - EDGE].map((v) => v / CELL)), 1, 0));
      for (const [[from, y], [to]] of rows) on.fill(true, y * (COLS + 1) + Math.ceil(from), y * (COLS + 1) + Math.floor(to) + 1);
      return on;
    };
    const sharp = corners(body, ...tail.map((point) => ring(point, thick / 2, 0, 2 * Math.PI, 12)));
    const lump = corners(soft);
    return Array.from({ length: COLS * ROWS }, (_, k) => {
      const at = k + Math.floor(k / COLS);
      const full = [at, at + 1, at + COLS + 1, at + COLS + 2].filter((c) => sharp[c]).length;
      return { sharp: full > 1, rim: full % 4 > 0, soft: lump[at], flip: next(), turn: next() };
    });
  });
}
let pictures;

export default {
  id: 'four-views',
  seconds: 16,
  still: 7,
  beats: [
    { at: 0, say: 'One prompt goes in, and four pictures begin as nothing but noise.' },
    { at: 2.4, say: 'The noise is cleared from all four together, a little at a time.' },
    { at: 5, say: 'The rough shape comes first, the same in each, and then the ears, the tail and the eyes.' },
    { at: 8.8, say: 'Made together, they agree: one cat, one collar, seen from four sides.' },
    { at: 11.4, say: 'Even the back, which nobody described, belongs to the same cat.' },
  ],
  setup: () => (pictures ??= squares(194)),

  draw(s, t, data) {
    // Quickly at first, while there is nothing to see, and slowly at the end.
    const noise = 0.5 * (1 - clamp((t - 0.8) / 8.2)) ** 2 + 0.5 * clamp((t - 13.4) / 2.2) ** 2;
    const loose = clamp((noise - 0.12) / 0.22);
    // One cat, so when it blinks or flicks its tail it does so in every picture.
    const once = (start, length) => Math.sin(Math.PI * clamp((t - start) / length)) ** 2;
    const alive = { blink: once(9.7, 0.4), wag: once(11.2, 0.7) + 0.7 * once(11.9, 0.7) };

    // The screen stands on a floor, folded so that its first edge is near us.
    const foot = [0, 1, 2, 3, 4].map((k) => [20 + k * WIDE, k % 2 ? 312 : 322]);
    s.fill([...foot, ...foot.map(([x, y]) => [x + 9, y + 11]).reverse()], s.tint(0.2));
    ORDER.forEach((side, k) => {
      // A panel stands with one edge nearer to us, so it narrows to the other.
      const near = k % 2 ? [0.93, 1] : [1, 0.93];
      const put = ([u, v]) => [20 + (k + u / WIDE) * WIDE, 186 + (v - 160) * lerp(...near, u / WIDE)];
      const flat = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(put);
      s.fill(flat(0, 0, WIDE, TALL), 'ink');
      s.fill(flat(EDGE, EDGE, WIDE - 2 * EDGE, TALL - 2 * EDGE - 3), 'paper');
      s.wash(flat(EDGE, EDGE, WIDE - 2 * EDGE, 200), [[0, 40], s.tint(0.4)], [[0, 200], 'paper'], { alpha: 1 - 2 * noise });
      s.fill(flat(EDGE, FLOOR - 14, WIDE - 2 * EDGE, TALL - EDGE - 3 - FLOOR + 14), s.tint(0.16), { alpha: 1 - 2 * noise });
      // While it is still coarse the cat is squares, and then it is itself.
      const coarse = noise > 0.12;
      if (!coarse) paintCat(s, side, ([x, y]) => put([CENTRE[side] + x * UNIT, FLOOR - y * UNIT]), { unit: UNIT, awake: 1 - clamp((noise - 0.04) / 0.08), ...alive });
      const marks = { ink: [], paper: [] };
      data[k].forEach(({ sharp, rim, soft, flip, turn }, n) => {
        const cat = turn < loose ? soft : sharp;
        const dark = flip < noise ? !cat : cat;
        if (dark && (coarse || !sharp || (rim && turn < 10 * noise - 0.2))) marks.ink.push(n);
        if (!dark && !coarse && sharp) marks.paper.push(n);
      });
      for (const [ink, list] of Object.entries(marks)) {
        s.shape((pen) => {
          for (const n of list) pen.rect(...put([EDGE + (n % COLS) * CELL, EDGE + Math.floor(n / COLS) * CELL]), CELL, CELL);
        }, { fill: ink });
      }
    });
    s.text('“a cat in a red collar”', W / 2, H - 22, { size: 26, face: 'serif', italic: true, anchor: 'middle' });
  },
};
