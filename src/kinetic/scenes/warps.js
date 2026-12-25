import { H, W, clamp, move } from '../geometry.js';

/**
 * One kernel launched over 128 by 80 threads, drawn as cloth on a loom, which
 * is where the word warp comes from. Each thread works out one point of the
 * Mandelbrot set, stood on end: the steps it takes to escape, 24 at most.
 * Threads go in groups of 32 that step together, so a group takes as long as
 * its slowest. It is all to scale. A cell is 24 steps wide, ink is steps worked
 * and red is steps spent waiting, so the number is the ink as a share of both.
 */
const [ACROSS, DOWN, LIMIT] = [128, 80, 24];
const CELL = W / ACROSS;
const FINE = 2.46 / DOWN;

const COUNTS = Array.from({ length: ACROSS * DOWN }, (_, k) => {
  const [a, b] = [FINE * (Math.floor(k / ACROSS) + 0.5) - 1.92, FINE * ((k % ACROSS) - 63.5)];
  let [x, y, steps] = [0, 0, 0];
  while (steps < LIMIT && x * x + y * y <= 4) {
    [x, y] = [x * x - y * y + a, 2 * x * y + b];
    steps += 1;
  }
  return steps;
});

// How many groups are on the loom at once, and the steps they take in a second.
const [SLOTS, PACE] = [20, 22];

export default {
  id: 'warps',
  seconds: 17,
  still: 13.5,
  beats: [
    { at: 0, say: 'An NVIDIA GPU runs threads in groups of 32 that move together, named warps after the loom.' },
    { at: 2, say: 'Each thread works out one point of this picture. Some need one step and some need twenty-four.' },
    { at: 4.8, say: 'A thread that finishes early waits, in red, until the slowest of its 32 is done.' },
    { at: 10, say: 'So the ink is work and the red is waiting, both drawn to scale.' },
    { at: 12.6, say: 'Groups of 8 by 4 wait less than rows of 32, because near points need much the same time.' },
  ],
  knobs: [
    { id: 'rows', label: 'Rows in a group of 32', min: 1, max: 4, step: 3, value: 1 },
  ],

  /** The groups in the order they are launched, each into the next free slot. */
  setup({ rows }) {
    const wide = 32 / rows;
    const free = Array(SLOTS).fill(0);
    const groups = Array.from({ length: COUNTS.length / 32 }, (_, n) => {
      const corner = ((n * wide) % ACROSS) + Math.floor((n * wide) / ACROSS) * rows * ACROSS;
      const threads = Array.from({ length: 32 }, (__, k) => corner + (k % wide) + Math.floor(k / wide) * ACROSS);
      const slowest = Math.max(...threads.map((k) => COUNTS[k]));
      const slot = free.indexOf(Math.min(...free));
      const start = free[slot];
      free[slot] += slowest + 1;
      return { threads, slowest, start };
    });
    const [work, all] = [COUNTS.reduce((a, b) => a + b), 32 * groups.reduce((sum, { slowest }) => sum + slowest, 0)];
    return { groups, share: work / all, done: 1 + Math.max(...free) / PACE };
  },

  draw(s, t, { groups, share, done }) {
    s.lines(Array.from({ length: ACROSS }, (_, i) => [[(i + 0.5) * CELL, 0], [(i + 0.5) * CELL, H]]), { stroke: 'faint', w: 0.6 });

    const [worked, spent] = [new Float32Array(COUNTS.length), new Float32Array(COUNTS.length)];
    for (const { threads, slowest, start } of groups) {
      const gone = clamp((t - 1) * PACE - start, 0, slowest);
      for (const k of threads) {
        worked[k] = Math.min(COUNTS[k], gone);
        spent[k] = gone > worked[k] ? gone : 0;
      }
    }
    /** Every thread is a strand down the sheet, as thick as it has steps. */
    const strands = (steps) => (pen) => {
      for (let i = 0; i < ACROSS; i += 1) {
        for (let j = 0, from = 0; j < DOWN; j += 1) {
          const here = steps[j * ACROSS + i];
          if (j + 1 < DOWN && here === steps[(j + 1) * ACROSS + i]) continue;
          const w = (CELL * here) / LIMIT;
          if (w > 0) pen.rect((i + 0.5) * CELL - w / 2, from * CELL, w, (j + 1 - from) * CELL);
          from = j + 1;
        }
      }
    };
    // Finished cloth is wound on over the top, and the loom is bare again.
    s.group({ at: [0, -H * move(t, 15, 1.8)] }, () => {
      s.shape(strands(spent), { fill: 'seal' });
      s.shape(strands(worked), { fill: 'ink' });
    });

    const shown = move(t, done + 0.2, 0.8) * (1 - move(t, 14.6, 0.5));
    s.text(`${Math.round(100 * share)}%`, W / 2, 286, { size: 84, fill: 'paper', anchor: 'middle', alpha: shown });
    s.text('at work', W / 2, 324, { size: 26, fill: 'paper', anchor: 'middle', alpha: shown });
  },
};
