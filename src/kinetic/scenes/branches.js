import { along, between, clamp, curve, distance, lerp, move, random } from '../geometry.js';

/**
 * One past, many futures, as bamboo. The culm is what the model remembers, a
 * block to a segment, and every shoot is a future: a cube pushed three times.
 * The blocks are counted by keeping the books of a copy-on-write table, as the
 * code does: a fork shares, the first write to a shared block copies that one,
 * a block nobody holds is free. The score is the code's too: the distance from
 * the goal after each push, later pushes counting for a little less.
 */
const PAST = 6;
const PUSHES = 3;
const FADE = 0.9;
const GOAL = [566, 108];
const ROOT = [[34, 410], [70, 330], [128, 262], [214, 214]];

/** A smooth line through points: Catmull and Rom's. */
function through(points, n = 14) {
  const at = (k) => points[clamp(k, 0, points.length - 1)];
  return points.slice(1).flatMap((_, k) => {
    const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    const p = (t) => [0, 1].map((i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t ** 3));
    return curve(p, 0, 1, n).slice(k ? 1 : 0);
  });
}

/** One segment of cane: narrow in the middle, and flared where it meets the next. */
function cane(line, w0, w1) {
  const side = (sign) => line.map(([x, y], k) => {
    const [a, b] = [line[Math.max(0, k - 1)], line[Math.min(line.length - 1, k + 1)]];
    const u = k / (line.length - 1);
    const reach = (sign * lerp(w0, w1, u) * (0.86 + 0.22 * (2 * u - 1) ** 6)) / 2 / (distance(a, b) || 1);
    return [x - reach * (b[1] - a[1]), y + reach * (b[0] - a[0])];
  });
  return [...side(1), ...side(-1).reverse()];
}

/** A bamboo leaf hanging from `at`, `long` in length, pointing along `angle`. */
function leaf([x, y], angle, long, p = 1) {
  const [c, q] = [Math.cos(angle), Math.sin(angle)];
  const put = (u, v) => [x + long * p * (u * c - v * q), y + long * p * (u * q + v * c)];
  const edge = (sign) => curve((u) => put(u, sign * 0.13 * Math.sin(Math.PI * u ** 0.62) + 0.1 * u * u), 0, 1, 10);
  return [...edge(1), ...edge(-1).reverse()];
}

const culm = through(ROOT, 20);
const past = Array.from({ length: PAST }, (_, k) => {
  const [a, b] = [k / PAST + 0.006, (k + 1) / PAST - 0.006];
  const line = curve((u) => along(culm, u), a, b, 14);
  return { line, shape: cane(line, lerp(46, 30, a), lerp(46, 30, b)) };
});
const FORK = culm.at(-1);
/** Leaves at the joints of the old cane: which joint, which way, how long. */
const LEAVES = [[3, 0.75, 60], [3, 1.2, 78], [3, 1.65, 54], [4, -2.2, 46], [4, -1.75, 58], [2, -2.75, 44], [2, -2.3, 56]]
  .map(([joint, angle, long]) => {
    const [x, y] = along(culm, joint / PAST);
    const out = angle > 0 ? 1 : -1;
    return { joint, angle, long, at: [x + 10 * out, y + 13 * out] };
  });

/** What a set of tables holds between them, each a list of blocks. */
const held = (tables) => new Set(tables.flat()).size;

function plan(count) {
  const next = random(23);
  const futures = Array.from({ length: count }, (_, k) => {
    const aim = lerp(-0.92, 0.72, count > 1 ? k / (count - 1) : 0.5);
    let at = FORK;
    const places = Array.from({ length: PUSHES }, (_, step) => {
      const turn = aim * (1.12 - 0.36 * step) + (next() - 0.5) * 0.24;
      const push = 112 + 16 * next();
      at = [at[0] + push * Math.cos(turn), at[1] + push * Math.sin(turn) * 0.86];
      return at;
    });
    const score = places.reduce((sum, place, step) => sum + FADE ** step * distance(place, GOAL), 0);
    return { places, score, line: through([FORK, ...places]) };
  });
  const best = futures.reduce((a, f, k) => (f.score < futures[a].score ? k : a), 0);

  const root = Array.from({ length: PAST }, (_, k) => `past ${k}`);
  const tables = futures.map(() => [...root]);
  const books = [held([root, ...tables])];
  for (let step = 0; step < PUSHES; step += 1) {
    tables.forEach((table, k) => {
      if (step) table.push(`${k} ${step}`);
      else table[PAST - 1] = `${k} copy`;
    });
    books.push(held([root, ...tables]));
  }
  return { futures, best, books, copied: count * tables[0].length, kept: held([tables[best]]) };
}

const cube = ([x, y], r) => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]];
/** When the shared block is copied, when each push starts, and how long it takes. */
const COPIED = 4.9;
const STARTS = [6, 7.4, 8.4];
const LASTS = [1.2, 0.9, 0.9];

export default {
  id: 'branches',
  seconds: 17,
  still: 14.6,
  beats: [
    { at: 0, say: 'A world model keeps its past in blocks, like a cane of bamboo.' },
    { at: 2.8, say: 'It imagines many futures. They share that past, and copy nothing.' },
    { at: COPIED, say: 'The first write to a shared block copies that block, and no more.' },
    { at: 7.2, say: 'After that each grows its own, a block to a push of the cube.' },
    { at: 9.6, say: 'Each is scored by how far its cube was from the dashed square.' },
    { at: 12, say: 'The best is kept. The others let go, and their blocks are free.' },
  ],
  knobs: [{ id: 'futures', label: 'Futures', min: 3, max: 12, step: 1, value: 8 }],

  setup: ({ futures }) => plan(futures),

  draw(s, t, { futures, best, books, copied, kept }) {
    const on = 1 - move(t, 16, 1);
    const ink = (p, name = 'ink') => s.mix('faint', name, p * on);
    const grown = STARTS.map((start, k) => move(t, start, LASTS[k]));
    const forked = move(t, 2.8, 1.3);
    const scored = move(t, 9.6, 1.4);
    const chosen = move(t, 12, 1.1);
    const thick = futures.length > 9 ? 10 : 13;

    // Mist, lying in the foot of the grove.
    s.wash([[0, 150], [640, 150], [640, 400], [0, 400]], [[320, 400], s.tint(0.27)], [[320, 190], 'paper']);

    // Pencil: the goal, and every future before it is written.
    s.line(cube(GOAL, 15), { close: true, stroke: ink(forked), w: 1.8, dash: [5, 5] });
    futures.forEach(({ line }) => s.line(line, { stroke: s.tint(0.45), w: 1.2 }));

    // How far each cube is from the goal, after its last push.
    futures.forEach(({ places }, k) => {
      if (k !== best || chosen < 1) s.line([places.at(-1), GOAL], { p: scored, stroke: 'muted', w: 1.2, dash: [2, 5], alpha: (1 - chosen) * on });
    });

    // The chosen future goes over the rest.
    const order = [...futures.keys()].sort((a, b) => (a === best) - (b === best));
    for (const k of order) {
      const { line } = futures[k];
      const tone = k === best ? s.mix(ink(1), 'seal', chosen * on) : s.mix(ink(1), 'faint', 0.5 * chosen);
      // The copy on its way out of the block it was made from.
      const out = move(t, COPIED, 1.1);
      if (out > 0 && grown[0] < 1) {
        const from = past.at(-1).shape;
        const to = cane(curve((u) => along(line, u), 0.012, 0.32, 14), thick, thick);
        const copy = from.map((point, n) => between(point, to[n], out));
        s.fill(copy, s.tint(0.45), { alpha: on });
        s.line(copy, { close: true, stroke: 'paper', w: 1.2, alpha: on });
      }
      for (let step = 0; step < PUSHES; step += 1) {
        const p = grown[step];
        if (p <= 0) continue;
        const [a, b] = [step / PUSHES + 0.012, (step + 1) / PUSHES - 0.008];
        const w = thick * (1 - 0.12 * step);
        s.fill(cane(curve((u) => along(line, u), a, lerp(a, b, p), 10), w, w * 0.92), tone, { alpha: on });
        // A leaf where one block ends and the next begins.
        if (!step) continue;
        const [joint, ahead] = [step / PUSHES, 0.02].map((u, n) => along(line, n ? step / PUSHES + u : u));
        const side = (k + step) % 2 ? 1 : -1;
        s.fill(leaf(joint, Math.atan2(ahead[1] - joint[1], ahead[0] - joint[0]) + side * 0.5, 36, p), tone, { alpha: on });
      }
      const step = grown.filter((p) => p > 0).length - 1;
      const at = step < 0 ? FORK : along(line, lerp(step, step + 1, grown[step]) / PUSHES);
      if (step >= 0) {
        s.fill(cube(at, 10), tone, { alpha: on });
        s.line(cube(at, 10), { close: true, stroke: 'paper', w: 1.5, alpha: on });
      }
    }

    for (const { joint, at, angle, long } of LEAVES) {
      const p = move(t, 1 + 0.3 * joint, 0.9);
      s.fill(leaf(at, angle, long, Math.max(p, 0.001)), s.tint(joint % 2 ? 0.95 : 0.72), { alpha: p * on });
    }

    // The past, inked block by block from the root.
    past.forEach(({ shape }, k) => {
      const p = move(t, 0.3 + 0.34 * k, 0.7) * on;
      s.line(shape, { close: true, stroke: s.tint(0.45), w: 1.2 });
      if (p <= 0) return;
      s.wash(shape, [shape[7], s.mix('paper', 'ink', p)], [shape[22], s.mix('paper', s.tint(0.7), p)]);
    });

    const step = [COPIED, ...STARTS.slice(1)].filter((start) => t >= start + 0.5).length;
    s.text(`${books[step]} blocks${step === PUSHES ? `, not ${copied}` : ''}`, 26, 52, { size: 28, fill: ink(move(t, 2, 0.8)) });
    s.text(`${kept} once one is kept`, 26, 82, { fill: 'muted', alpha: chosen * on });
  },
};
