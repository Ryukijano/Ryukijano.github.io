import { between, box, clamp, lerp, move } from '../geometry.js';

/**
 * Doubling, drawn exactly. A list for n qubits holds 2^n numbers, and sheet n
 * has an area of 2^n. A sheet of paper in the proportion 1 to √2 has twice the
 * area of its half and the same shape, so every new sheet fits along the side
 * of all the ones before it, and they wind round each other for ever.
 */
const FIRST = 4;
const MEET = 19;
const LAST = 26;
/** One number, the cell that everything is counted in. */
const CELL = [2 ** -0.25, 2 ** 0.25];

/** The sheets, and the rectangle that each one completes. */
export function sheets() {
  let whole = [0, 0, ...CELL];
  return Array.from({ length: LAST + 5 }, (_, n) => {
    const [i, j] = [[1, 0], [0, 1], [-1, 0], [0, -1]][n % 4];
    const [x, y, w, h] = whole;
    whole = [Math.min(x, x + i * w), Math.min(y, y + j * h), i ? 2 * w : w, j ? 2 * h : h];
    return { x: x + i * w, y: y + j * h, w, h, i, j, whole };
  });
}

/** How many qubits the view takes in: a steady climb, a stop at nineteen, and on. */
const climb = (t, from, to, start, length) => lerp(from, to, clamp((t - start) / length));
const reach = (t) => (t < 9.6 ? climb(t, FIRST, MEET - 1, 1.4, 7.7) : t < 12.4 ? MEET - 1 + move(t, 9.6, 1.5) : climb(t, MEET, LAST, 12.4, 3.5));

export default {
  id: 'crossover',
  seconds: 18,
  still: 11.8,
  beats: [
    { at: 0, say: 'Four qubits need a list of sixteen numbers. The sheet on the right has a cell for each.' },
    { at: 1.4, say: 'Every extra qubit doubles the list, so each new sheet is twice the size of the last.' },
    { at: 6, say: 'Up to eighteen qubits, my simulator gets through the list before Qiskit Aer does.' },
    { at: 9.6, say: 'The nineteenth sheet holds 524,288 numbers, and here Aer takes the lead.' },
    { at: 12.4, say: 'Seven more, and the nineteenth is the size of a stamp.' },
  ],

  setup: sheets,

  draw(s, t, all) {
    const last = t > 17.3;
    const on = move(t, 0.2, 0.9) * (1 - move(t, 16.6, 0.7));
    const q = last ? FIRST : reach(t);
    const now = Math.floor(q + 1e-9);
    const out = move(q - now, 0, 1);
    // The view starts far enough back to count the first sheet, then moves in. It
    // keeps what there is so far in the middle, leaning towards the oldest.
    const close = move(q, FIRST, 4);
    const scale = Math.sqrt(lerp(195000, 310000, close) / 2 ** (q + 1));
    const middle = ([x, y, w, h]) => between([x + w / 2, y + h / 2], [CELL[0] / 2, CELL[1] / 2], 0.24 * close);
    const [cx, cy] = between(middle(all[now].whole), middle(all[now + 1].whole), out);
    const at = (x, y, w, h) => box(320 + (x - cx) * scale, 200 + (y - cy) * scale, w * scale, h * scale);
    const faint = 1 - move(t, 17, 0.3) + move(t, 17.3, 0.6);

    for (let n = Math.min(all.length - 1, now + 4); n > now; n -= 1) s.line(at(all[n].x, all[n].y, all[n].w, all[n].h), { close: true, stroke: 'faint', w: 1.2, alpha: faint });
    for (let n = q > now ? now + 1 : now; n >= 0; n -= 1) {
      const { x, y, w, h, i, j } = all[n];
      if (w * scale < 2) break;
      // A new sheet slides out from under all the ones before it.
      const under = n > now ? 1 - out : 0;
      const sheet = at(x - i * w * under, y - j * h * under, w, h);
      const ends = i ? [sheet[0], sheet[1]] : [sheet[0], sheet[3]];
      if (i + j < 0) ends.reverse();
      const [ink, pale] = n === MEET ? ['seal', lerp(0.1, 0.98, move(q, MEET + 1, 2))] : ['ink', 0.02];
      s.wash(sheet, [between(...ends, 0.12), s.mix('paper', ink, 0.98 * on)], [between(...ends, 0.8), s.mix('paper', ink, pale * on)]);
      // One cell for every number, for as long as they can be told apart.
      const cells = clamp((CELL[0] * scale - 5) / 9) * on;
      if (cells > 0) {
        const [[x0, y0], , [x1, y1]] = sheet;
        const rules = [];
        for (let u = x0 + CELL[0] * scale; u < x1 - 1; u += CELL[0] * scale) rules.push([[u, y0], [u, y1]]);
        for (let v = y0 + CELL[1] * scale; v < y1 - 1; v += CELL[1] * scale) rules.push([[x0, v], [x1, v]]);
        s.lines(rules, { stroke: s.tint(0.4), w: 1.2, cap: 'butt', alpha: cells });
      }
      s.line(sheet, { close: true, stroke: s.mix('faint', 'ink', on), w: 2, alpha: faint });
      if (n === MEET) {
        // Its name sits by the crease while the sheet runs off the view, then in the middle.
        const settled = move(q, MEET + 1.9, 1.6);
        const tall = h * scale;
        const size = Math.max(18, lerp(0.34, 0.52, settled) * tall);
        const y = Math.max(sheet[2][1] - lerp(0.24, 0.5, settled) * tall + 0.34 * size, 9 + 0.7 * size);
        s.text(MEET, (sheet[0][0] + sheet[1][0]) / 2, y, { size, face: 'serif', italic: true, anchor: 'middle', fill: 'paper', alpha: out > 0 && n > now ? move(out, 0.6, 0.4) * on : on, always: true });
      }
    }

    s.fill(at(0, 0, ...CELL), s.tint(0.98 * on));

    const count = (2 ** Math.min(now, LAST)).toLocaleString('en-GB');
    const face = { size: 46, face: 'serif', italic: true };
    const slip = box(24, 320, s.measure(count, face) + 34, 56);
    s.fill(slip, 'paper', { alpha: on });
    s.line(slip, { close: true, w: 2.2, alpha: on });
    s.text(count, 41, 363, { ...face, alpha: on, always: true });
  },
};
