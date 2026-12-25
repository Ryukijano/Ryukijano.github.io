import { between, curve, lerp, move, random } from '../geometry.js';

/**
 * A cell dividing, twice. Each chromosome is drawn after it has been copied:
 * two strands joined at the waist, which part so that each new cell gets one of
 * each. The second time the checkpoint does not wait for the last pair to be
 * held from both sides, so both its strands go to the one side that has it.
 * General biology in an invented cell with four chromosomes, and nobody's in
 * particular.
 */
const [CX, CY] = [320, 180];

// Lengths of the arms above and below the waist, and its place in the row.
const PAIRS = [[20, 36, -108], [17, 29, -38], [23, 35, 30], [15, 27, 97]];
const LOOSE = 1;
// How four strands stand round their pole, and how five crowd round it.
const FAN = [-72, -24, 24, 72];
const CROWDED = [-88, [-46, -2], 42, 86];
const SECOND = 8.7;

/** The skin of one cell or two: a level line of two soft blobs, `apart` from the middle. */
function skin(apart, size, tall) {
  const high = (x) => {
    const both = Math.exp(-(((x - apart) / size) ** 2)) + Math.exp(-(((x + apart) / size) ** 2));
    return tall * size * Math.sqrt(Math.max(0, Math.log(5 * both)));
  };
  let wide = apart;
  while (high(wide) > 0) wide += 0.5;
  const top = curve((a) => [-wide * Math.cos(a), -high(wide * Math.cos(a))], 0, Math.PI, 180);
  return { high, line: [...top, ...top.toReversed().map(([x, y]) => [x, -y])].map(([x, y]) => [CX + x, CY + y]) };
}

/** One strand on its way to side `to`. Its arms lie across the line to the pole, and lean `back` along it. */
const strand = ([x, y], arms, to, turn, back) => curve((v) => {
  const far = Math.abs(v) * arms[v < 0 ? 0 : 1];
  const lean = back * (1 - (1 - Math.abs(v)) ** 2.4);
  const [a, b] = [far * Math.sin(lean), Math.sign(v) * far * Math.cos(lean)];
  return [x - to * (a * Math.cos(turn) - b * Math.sin(turn)), y + a * Math.sin(turn) + b * Math.cos(turn)];
}, -1, 1, 16);

/** One division, `u` seconds in. When it is `early`, nothing waits for the loose pair. */
function division(s, u, early) {
  const on = move(u, 0.1, 0.8);
  const ink = s.mix('faint', 'ink', on);
  const caught = early ? 0 : move(u, 1.7, 1.3);
  const go = early ? 2.7 : 3.5;
  const part = move(u, go, 2.2);
  const pinch = move(u, go + 0.3, 2.4);
  const told = move(u, go + 2.3, 0.7);

  const { high, line } = skin(lerp(48, 167, pinch), lerp(107, 102, pinch), lerp(1.02, 1.2, pinch));
  s.wash(line, [[CX, 24], s.mix('paper', 'muted', 0.66)], [[CX, 330], s.mix('paper', 'muted', 0.06)], { alpha: on });

  // The spindle: threads from pole to pole, no wider than the cell lets them be.
  const pole = lerp(136, 212, part);
  const thread = (share) => (x) => [CX + x, CY + share * 0.82 * high(x) * Math.max(0, 1 - (x / pole) ** 2) ** 0.6];
  for (let k = -12; k <= 12; k += 1) s.line(curve(thread(k / 12), -pole, pole, 48), { stroke: ink, w: 1 });
  for (const side of [-1, 1]) {
    s.lines(Array.from({ length: 13 }, (_, k) => {
      const a = (k - 6) * 0.27;
      return [8, 15 + 17 * random(k + 5)()].map((r) => [CX + side * (pole + r * Math.cos(a)), CY + r * Math.sin(a)]);
    }), { stroke: ink, w: 1.2 });
    s.dot([CX + side * pole, CY], 5.5, ink);
  }

  const place = (to, degrees, p) => {
    const turn = (degrees * Math.PI * p) / 180;
    const far = 60 - 8 * Math.abs(Math.sin(turn));
    return { turn, home: [CX + to * (pole - far * Math.cos(turn)), CY + far * Math.sin(turn)] };
  };
  const pairs = PAIRS.map(([up, down, row], k) => [-1, 1].map((side) => {
    const loose = k === LOOSE ? 1 - caught : 0;
    const astray = early && k === LOOSE;
    const to = astray ? -1 : side;
    // The loose pair is hauled off whole, and comes apart on the way.
    const p = astray ? move(u, go + 0.6, 2) : part;
    const { turn, home } = place(to, early && to < 0 ? [CROWDED[k]].flat().at(side < 0 ? 0 : -1) : FAN[k], p);
    const at = between([CX + side * 5.8 - 60 * loose, CY + row], home, p);
    // The arms lean towards their own side until they are pulled; then they trail.
    const points = strand(at, [up, down].map((far) => far * lerp(1, 1.12, p)), to, turn, lerp(to === side ? -0.36 : 0.36, 0.98, p));
    const holds = [[side, astray && side > 0 ? 0.6 * move(u, 1.1, 1.5) * (1 - part) : k === LOOSE && side > 0 ? caught : 1]];
    if (to !== side) holds.push([to, p]);
    return { at, loose, points, holds, p };
  }));

  for (const { at, holds } of pairs.flat()) {
    for (const [side, reach] of holds) {
      const hold = [CX + side * pole, CY];
      const [x, y] = between(hold, at, reach);
      const far = Math.hypot(x - hold[0], y - hold[1]);
      if (reach > 0.01) s.lines([-3.4, 0, 3.4].map((d) => [hold, [x - (d * (y - CY)) / far, y + (d * (x - hold[0])) / far]]), { stroke: ink, w: 1.4 });
    }
  }
  // Each pair is cut as one block, clear of its neighbours, and its strands from each other only as they part.
  for (const pair of pairs) {
    for (const { points } of pair) s.line(points, { stroke: 'paper', w: 19 });
    for (const { points, loose, p } of pair) {
      s.line(points, { stroke: 'paper', w: lerp(14, 19, p) });
      s.line(points, { stroke: s.mix('faint', s.mix('ink', 'seal', loose), on), w: 14.5 });
    }
  }
  if (early) {
    // The place on the other side that nothing came to.
    const { turn, home } = place(1, FAN[LOOSE], 1);
    const gap = strand(home, PAIRS[LOOSE].map((far) => 1.12 * far), 1, turn, 0.98);
    s.line(gap, { stroke: 'seal', w: 16.5, alpha: told });
    s.line(gap, { stroke: 'paper', w: 13, alpha: told });
  }

  s.line(line, { close: true, stroke: ink, w: 3 });
  (early ? ['one too many', 'one too few'] : ['a full set', 'a full set']).forEach((words, k) => s.text(words, CX + (k ? 167 : -167), 374, { anchor: 'middle', alpha: told }));
}

export default {
  id: 'uneven-split',
  seconds: 18,
  still: 14.9,
  beats: [
    { at: 0, say: 'Before a cell divides, each chromosome is copied, and the pair must be held from both sides.' },
    { at: 1.7, say: 'One pair is still loose, so a checkpoint makes the cell wait for it.' },
    { at: 3.4, say: 'Now every pair is held. They part, and each new cell gets one copy of everything.' },
    { at: SECOND, say: 'In this cell the checkpoint lets go too early, with one pair held from one side only.' },
    { at: 12, say: 'Both of its copies go the same way: one cell has one too many, the other one too few.' },
  ],

  draw(s, t) {
    const [next, back] = [move(t, 8, 0.8), move(t, 17.1, 0.9)];
    s.group({ alpha: 1 - next }, () => division(s, t, false));
    s.group({ alpha: next * (1 - back) }, () => division(s, t - SECOND, true));
    s.group({ alpha: back }, () => division(s, 0, false));
  },
};
