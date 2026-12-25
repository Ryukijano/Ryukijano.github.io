import { box, clamp, lerp, move, random } from '../geometry.js';

/**
 * Low-autocorrelation binary sequences, as a noren of thirteen panels. The top
 * band is the sequence: ink for plus, paper for minus. A copy slides along it a
 * place at a time, and each pass weaves a row: ink where the two agree, paper
 * where they differ. Whatever does not cancel is left over at the selvedge, one
 * stitch for each match too many (or, in outline, each mismatch). The energy is
 * the sum of the squares of those leftovers.
 */
const N = 13;
const START = '---------+---';
// A real tabu search: always the best turn that does not undo one of the last
// six, and of two equally good, the one on the shorter way home. Only the turns
// are kept: every energy shown is worked out below, from the signs on the sheet.
const TURNS = [6, 8, 2, 9, 3, 0, 7, 4, 6, 10, 1, 12];
const STARTS = [7.8, 8.9, 10, 11, 11.4, 11.8, 12.2, 12.6, 13, 13.4, 13.8, 14.25];
/** When the copy sets off on its `k`th place. The first three are slow enough to follow. */
const passes = (k) => (k < 4 ? 0.7 + 1.1 * k : 4.2 + 0.21 * (k - 3));

const LEFT = 24;
const WIDE = 37;
const TOP = 42;
const BAND = 48;
const ROW = 24;
const THREADS = 9;
const top = (row) => (row ? TOP + BAND + 5 + (row - 1) * ROW : TOP);
const tall = (row) => (row ? ROW - 3 : BAND);

/** Matches minus mismatches at every shift from 1 to 12. */
const leftovers = (signs) => Array.from({ length: N - 1 }, (_, k) => signs.slice(k + 1).reduce((sum, sign, i) => sum + sign * signs[i], 0));
export const energy = (signs) => leftovers(signs).reduce((sum, c) => sum + c * c, 0);

/** The signs, their leftovers and their energy, before and after every turn. */
export function replay() {
  const states = [[...START].map((c) => (c === '+' ? 1 : -1))];
  for (const j of TURNS) states.push(states.at(-1).map((sign, i) => (i === j ? -sign : sign)));
  return states.map((signs) => ({ signs, over: leftovers(signs), energy: energy(signs) }));
}

export default {
  id: 'labs',
  seconds: 18,
  still: 16.4,
  beats: [
    { at: 0, say: 'Thirteen signs hang in a row, each one ink or paper.' },
    { at: 1.8, say: 'A copy slides along, a place at a time, and each pass weaves a row: ink where the two agree.' },
    { at: 6.4, say: 'Take mismatches from matches, and the rest is left over at the edge. Squared and added: 302.' },
    { at: 7.8, say: 'A search turns over one sign at a time, always the turn that leaves the least.' },
    { at: 11, say: 'It may not undo what it has just done, so it can climb out of a dead end.' },
    { at: 15, say: 'Six loose stitches, the fewest that thirteen signs can leave. This is the Barker sequence.' },
  ],

  setup: () => {
    // Kasuri: the threads are dyed before they are woven, so no block ends straight.
    const chance = random(13);
    const loose = Array.from({ length: N * N }, () => Array.from({ length: 2 * THREADS }, () => 3.6 * (chance() - 0.5)));
    return { states: replay(), loose };
  },

  draw(s, t, { states, loose }) {
    const on = move(t, 0.2, 0.9) * (1 - move(t, 17.1, 0.8));
    const turned = TURNS.map((_, n) => clamp((t - STARTS[n]) / (n < 3 ? 0.95 : n < 11 ? 0.4 : 0.8)));
    const pencil = (ink) => s.mix('faint', ink, on);
    const hang = (j, y) => LEFT + j * WIDE + 3 * ((y - TOP) / 340) ** 1.5 * Math.sin((Math.PI * t) / 3 + j * 0.5);

    /** One block of dyed thread, `turn` of the way over. */
    const block = (x, row, ink, turn, threads) => {
      const half = (WIDE / 2 - 2.4) * Math.abs(Math.cos(Math.PI * turn));
      const across = (n) => x + WIDE / 2 + half * ((2 * n) / THREADS - 1);
      const end = (n, at) => [[across(n), at], [across(n + 1), at]];
      const upper = Array.from({ length: THREADS }, (_, n) => end(n, top(row) + 1.5 + threads[n])).flat();
      const lower = Array.from({ length: THREADS }, (_, n) => end(n, top(row) + tall(row) - 1.5 + threads[n + THREADS])).flat();
      s.fill([...upper, ...lower.reverse()], ink);
    };

    // The rod, and thirteen panels of undyed cloth.
    s.line([[12, 29], [628, 29]], { stroke: pencil('ink'), w: 6 });
    for (let j = 0; j < N; j += 1) {
      const foot = top(j) + tall(j) + 3;
      const down = [TOP, 150, 220, 300].filter((y) => y < foot).concat(foot);
      const panel = [...down.map((y) => [hang(j, y) + 1.5, y]), ...down.reverse().map((y) => [hang(j, y) + WIDE - 1.5, y])];
      s.fill(panel, s.tint(0.05 * on));
      s.line(panel, { close: true, stroke: pencil('muted'), w: 1.2 });
      for (const x of [9, WIDE - 9]) s.line([[hang(j, TOP) + x, 24], [hang(j, TOP) + x, TOP]], { stroke: pencil('ink'), w: 4, cap: 'butt' });
    }

    // Every block: the sequence itself in row 0, then one row for each shift.
    for (let row = 0; row < N; row += 1) {
      for (let j = row; j < N; j += 1) {
        const here = clamp((t - (row ? passes(row) + (row < 4 ? 0.5 : 0.1) : 0.6)) * 4 - (j - row) / (row < 4 ? 6 : 14)) * on;
        if (here <= 0) continue;
        // A turned sign turns every block it had a hand in, the nearest first.
        let sign = states[0].signs[j] * (row ? states[0].signs[j - row] : 1);
        let turn = 0;
        TURNS.forEach((which, n) => {
          if (which !== j && (which !== j - row || !row)) return;
          const p = move(turned[n], row / 26, 0.5);
          if (p >= 0.5) sign = -sign;
          if (p < 1) turn = p || turn;
        });
        if (sign > 0) block(hang(j, top(row)), row, s.mix('paper', s.tint(lerp(1, 0.7, row / N)), here), turn, loose[j * N + row]);
      }
    }

    // The copy, one place further along at every pass, like a shuttle.
    const shift = Array.from({ length: N - 1 }, (_, k) => move(t, passes(k + 1), k < 3 ? 0.6 : 0.21)).reduce((a, b) => a + b);
    const shown = move(t, 1.6, 0.3) * (1 - move(shift, 9.5, 2));
    if (shown > 0) {
      const y = lerp(TOP + 13, top(2) + ROW * Math.max(shift - 1, 0), clamp(shift));
      s.group({ at: [LEFT + shift * WIDE, y], alpha: shown }, () => {
        const strip = box(0, 0, N * WIDE, tall(1));
        s.fill(strip, 'paper');
        states[0].signs.forEach((sign, j) => sign > 0 && s.fill(box(j * WIDE, 0, WIDE, tall(1)), 'ink'));
        s.lines(Array.from({ length: N - 1 }, (_, j) => [[(j + 1) * WIDE, 1], [(j + 1) * WIDE, tall(1) - 1]]), { stroke: 'muted', w: 1.2, cap: 'butt' });
        s.line(strip, { close: true, w: 2.4 });
      });
    }

    // What is left over, and its energy, both following the turn in hand.
    const n = turned.filter((p) => p >= 1).length;
    const half = move(turned[n] ?? 0, 0.3, 0.7);
    const out = move(t, 6.4, 0.8) * on;
    const answer = s.mix('ink', 'seal', move(t, 15.1, 0.6));
    states[n].over.forEach((from, k) => {
      const c = lerp(from, states[n + 1]?.over[k] ?? from, half) * move(t, 6.4 + k * 0.03, 0.6);
      for (let i = 0; i < Math.abs(c); i += 1) {
        const stitch = box(LEFT + N * WIDE + 7 + i * 13.5, top(k + 1) + 1.5, 10.5 * Math.min(1, Math.abs(c) - i), tall(1) - 3);
        if (c > 0) s.fill(stitch, answer, { alpha: on });
        else s.line(stitch, { close: true, w: 1.5, alpha: on });
      }
    });
    const number = { size: 150, face: 'serif', italic: true, fill: answer, always: true };
    s.text(states[n].energy, LEFT - 2, 370, { ...number, alpha: out * (1 - 2 * half) });
    if (half > 0.5) s.text(states[n + 1].energy, LEFT - 2, 370, { ...number, alpha: out * (2 * half - 1) });
  },
};
