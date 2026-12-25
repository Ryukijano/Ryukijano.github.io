import { box, clamp, curve, lerp, move, random, ring } from '../geometry.js';

/**
 * Every request goes to the smallest model that can take it. Here a request is a
 * stone and the models are holes in a plank, each wider than the one before, so
 * a stone drops into the first hole that is wide enough and nobody has to choose.
 * The sizes are invented. The stones turn by just as much as they travel, and
 * the grain runs round the holes the way water would.
 */
const PRINT = box(24, 24, 592, 352);
// The plank: the line the stones roll along, half its depth, its right end, and its front edge.
const [LINE, HALF, END, EDGE] = [144, 104, 478, 29];
const HOLES = [
  { name: 'tools', x: 62, r: 13.5 },
  { name: 'browser', x: 153, r: 22.5 },
  { name: 'phone', x: 246, r: 33.5 },
  { name: 'desktop', x: 348, r: 46 },
];
// Each by its size, when it sets off and how fast it rolls. The first is slow enough to look at.
const STONES = [[11.5, 0, 52], [20, 1.9, 170], [30.5, 3.1, 170], [42.5, 4.7, 170], [54, 6.4, 170]].map(([r, start, pace]) => ({ r, start, pace, hole: HOLES.find((hole) => hole.r > r) }));
const [WAIT, REST] = [460, [440, LINE + HALF - 24]];

/** Puffs of cloud, back to front. The last stone falls in after the first few of them. */
const [BEHIND, PUFFS] = [5, [
  [618, 200, 32], [580, 226, 36], [532, 254, 32], [616, 258, 40], [566, 280, 38], [500, 288, 36],
  [612, 322, 42], [458, 326, 30], [522, 344, 40], [416, 350, 26], [566, 366, 50, true], [468, 368, 32], [380, 366, 20], [350, 374, 14],
]];

/** Lines of flow past the holes, which is how grain grows round knots. */
function grain() {
  const lines = [];
  for (const side of [-1, 1]) {
    for (let c = 3.6; c < HALF + 4; c += 6.8) {
      const level = (x) => c + 2.2 * Math.sin(0.018 * x + 0.21 * c * side) + 1.3 * Math.sin(0.043 * x - 0.4 * c);
      lines.push(curve((x) => {
        let [low, high] = [0, c + 60];
        for (let k = 0; k < 24; k += 1) {
          const y = (low + high) / 2;
          const flow = y * (1 - HOLES.reduce((sum, hole) => sum + (hole.r + 3) ** 2 / ((x - hole.x) ** 2 + y * y), 0));
          if (flow < level(x)) low = y;
          else high = y;
        }
        return [x, LINE + side * low];
      }, 0, END, c < 42 ? 96 : 34)); // finer where it has to bend
    }
  }
  return lines;
}

export default {
  id: 'smallest-model',
  seconds: 15.6,
  still: 11.6,
  beats: [
    { at: 0, say: 'Each stone is a request. The mark on it is something personal.' },
    { at: 1.6, say: 'A small one drops into the first hole: the smallest model can take it.' },
    { at: 4.4, say: 'A bigger one rolls over the small holes until one is wide enough.' },
    { at: 9, say: 'The last fits none of them. Its mark is taken off, and stays here.' },
    { at: 11.8, say: 'The bare stone goes on to the cloud.' },
  ],

  setup() {
    const r = random(4);
    // Specks on a ball, each by how far round it is and how far up or down.
    return { lines: grain(), specks: Array.from({ length: 60 }, () => [2 * Math.PI * r(), Math.asin(1.8 * r() - 0.9)]) };
  },

  draw(s, t, { lines, specks }) {
    const back = move(t, 14.6, 0.9);
    s.wash(PRINT, [[0, 24], s.mix('paper', 'muted', 0.62)], [[0, 340], 'paper']);

    const cloud = (puffs) => s.group({ clip: PRINT }, () => puffs.forEach(([x, y, r, plain]) => {
      s.dot([x, y], r, 'paper', { stroke: 'ink', w: 2.2 });
      // Each puff has one curl in it, wound the way the old prints wind them.
      if (!plain) s.line(curve((a) => [x + (r - 6 - 0.075 * r * a) * Math.cos(a - 2.7), y + (r - 6 - 0.075 * r * a) * Math.sin(a - 2.7)], 0, 8, 40), { w: 1.6 });
    }));
    cloud(PUFFS.slice(0, BEHIND));

    // The plank.
    s.group({ clip: PRINT }, () => {
      s.fill(box(0, LINE - HALF, END, 2 * HALF + EDGE), 'ink');
      s.group({ clip: box(0, LINE - HALF, END, 2 * HALF) }, () => lines.forEach((line, k) => s.line(line, { stroke: 'paper', w: k % 3 ? 1.1 : 1.8 })));
      s.line([[0, LINE + HALF], [END, LINE + HALF]], { stroke: 'paper', w: 2 });
      for (const { x, r, name } of HOLES) {
        s.dot([x, LINE], r + 1, 'ink', { stroke: 'paper', w: 2 });
        s.text(name, x, LINE + HALF + 21, { size: 20, anchor: 'middle', fill: 'paper' });
      }
    });

    /** Something personal: a block with a head and shoulders cut in it. */
    const portrait = (print, ink) => {
      print(box(-0.38, -0.38, 0.76, 0.76), ink);
      print(ring([0, -0.12], 0.12, 0, 2 * Math.PI, 14), 'paper');
      print(ring([0, 0.28], 0.21, Math.PI, 2 * Math.PI, 12), 'paper');
    };
    /** A stone from above. What is on top of it goes over the front as it rolls. */
    const stone = (r, roll, mark) => {
      const face = (u, v) => [r * Math.cos(v) * Math.sin(clamp(u, -Math.PI / 2, Math.PI / 2)), r * Math.sin(v)];
      const facing = (u) => u - 2 * Math.PI * Math.round(u / (2 * Math.PI));
      s.dot([0, 0], r, 'paper', { stroke: 'ink', w: 2.6 });
      const near = specks.map(([u, v]) => [facing(u + roll), v]).filter(([u]) => Math.abs(u) < 1.35).map(([u, v]) => face(u, v));
      s.lines(near.map(([x, y]) => [[x, y], [x + 0.1, y]]), { w: clamp(r / 18, 1, 2.4) });
      for (const share of [0.9, 0.79, 0.68]) s.line(ring([0, 0], r * share, 0.95 - share * 0.85, 0.95 + share * 0.85, 16), { w: clamp(r / 12, 1, 2.2) });
      const at = facing(roll);
      if (Math.abs(at) > 2) return;
      const print = (points, ink) => s.fill(points.map(([u, v]) => face(at + u, v)), ink);
      if (mark) portrait(print, mark);
      else print(box(-0.36, -0.36, 0.72, 0.72), 'faint');
    };
    const picked = move(t, 9.4, 0.6);
    STONES.forEach(({ r, start, pace, hole }) => {
      const to = hole ? hole.x : WAIT;
      const trip = (to + r + 8) / pace;
      const lands = start + trip;
      // How much of the trip is left, in seconds. A hole stops a stone; the last one has to slow down.
      const left = Math.min(trip, lands - t);
      const rest = hole || left > 0.5 ? Math.max(0, left) : 0.5 * Math.max(0, left + 0.5) ** 2;
      const going = hole ? 0 : move(t, 12, 1.3);
      const x = to - pace * rest + 100 * going;
      const sunk = hole ? move(t, lands - 0.05, 0.25) : 0;
      s.group({ clip: PRINT, alpha: hole ? 1 - back : 1 }, () => {
        if (!sunk) s.group({ clip: box(0, LINE - HALF, END, 2 * HALF) }, () => s.dot([x + 8, LINE + 10], r, 'ink'));
        s.group({ at: [x, LINE + 118 * going ** 2 + (hole ? 0 : 110 * move(t, 14.2, 1.3))], scale: 1 - 0.05 * sunk - 0.1 * going }, () => stone(r, (x - to) / r, hole ? 'ink' : t < 10 && s.mix('ink', 'seal', picked)));
        if (sunk) s.line(ring([x, LINE], r, 3.4, 5.2, 20), { w: 5 * sunk });
      });
    });

    // The mark of the one that goes on is picked out, taken off, and laid on the plank.
    const off = move(t, 10, 1.4);
    if (t >= 10) {
      const size = lerp(54, 40, off) * (1 + 0.5 * Math.sin(Math.PI * off));
      s.group({ at: [lerp(WAIT, REST[0], off), lerp(LINE, REST[1], off)], turn: -0.14 * off, alpha: 1 - back }, () => {
        portrait((points, ink) => s.fill(points.map((p) => p.map((v) => v * size)), ink), 'seal');
      });
    }
    cloud(PUFFS.slice(BEHIND));
    for (const [from, to, y] of [[214, 338, 368], [250, 326, 360]]) s.line([[from, y], [to, y]], { w: 2 });
    s.text('cloud', 566, 356, { anchor: 'middle' });
  },
};
