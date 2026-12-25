import { box, lerp, move } from '../geometry.js';

/**
 * A double helix with the proportions of real DNA, at nine units to the
 * ångström: twenty across, 3.4 from one letter to the next, ten and a half
 * letters to a right-handed turn, and one groove twelve wide for every
 * twenty-two of the other. Only inside the reading window is the twist taken
 * out. The sequence is invented, and the circuit is a schematic.
 */
const RISE = 30.6;
const R = 90;
const TWIST = (2 * Math.PI) / (10.5 * RISE);
const NARROW = (2 * Math.PI * 12) / 34;
const FACE = (Math.PI - NARROW) / 2;
const RIBBON = 50;
const SEQUENCE = 'CGTCACGGATCCTATAAAGGCAG';
const SWITCH = SEQUENCE.indexOf('TATAAA');
const PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' };
const TONE = { A: 0.95, T: 0.04, G: 0.67, C: 0.22 };
const place = (k) => (k + 0.5) * RISE - 26;
/** Half the width of the window: room for six letters. */
const HALF = 3 * RISE + 5;
const [START, END, HOME] = [126, 520, place(SWITCH + 2.5)];

export default {
  id: 'promoter',
  seconds: 17,
  still: 13.4,
  beats: [
    { at: 0, say: 'Somewhere on this stretch of DNA there may be a promoter, where a gene is switched on.' },
    { at: 1.2, say: 'A window slides along and irons the helix flat, so that the letters can be read.' },
    { at: 4.8, say: 'A always faces T, and G always faces C. A small quantum circuit does the reading.' },
    { at: 9.2, say: 'Once all of it is read, the window goes back to the stretch that looks like a switch.' },
    { at: 12, say: 'TATAAA is a spelling found just ahead of many genes.' },
  ],

  draw(s, t) {
    const again = t > 16.5;
    const on = move(t, 0.1, 0.9) * (1 - move(t, 15.6, 0.7));
    const at = again ? START : t < 9.6 ? lerp(START, END, move(t, 1.2, 7.8)) : lerp(END, HOME, move(t, 9.6, 1.8));
    const read = again ? START + HALF : lerp(Math.max(at, t < 9.6 ? 0 : END) + HALF, 760, move(t, 8.8, 1));

    // The strands turn at their usual rate everywhere but in the window.
    const slack = (u) => 12 * Math.log(1 + Math.exp((u - HALF) / 12));
    const angle = (x) => FACE + TWIST * (slack(x - at) - slack(at - x));

    /** The line that runs along a ribbon `u` from its middle, cut at every half turn. */
    const along = (phase, u) => {
      const halves = new Map();
      for (let x = -90; x <= 740; x += 6) {
        const lean = (R * (angle(x + 1) - angle(x - 1))) / 2;
        const long = Math.hypot(1, lean);
        const a = angle(x) + phase + u / long / R;
        const half = Math.floor(a / Math.PI);
        if (!halves.has(half)) halves.set(half, []);
        halves.get(half).push([x - (lean / long) * u, -R * Math.cos(a)]);
      }
      return halves;
    };
    const ribbons = [0, NARROW].flatMap((phase) => {
      const [left, right, ...threads] = [-0.5, 0.5, -0.37, 0.37].map((u) => along(phase, u * RIBBON));
      return [...left.keys()].filter((half) => right.has(half)).map((half) => ({
        // Even half turns pass in front of the axis, odd ones behind it.
        front: half % 2 === 0,
        band: [...left.get(half), ...right.get(half).reverse()],
        threads: threads.map((line) => line.get(half) ?? []),
      }));
    });

    /** The whole helix, from pencil at 0 to full ink at 1. */
    const helix = (dark) => {
      const edge = { close: true, w: 1.8, stroke: s.mix('faint', 'ink', dark) };
      for (const { band } of ribbons.filter(({ front }) => !front)) {
        s.fill(band, s.tint(0.32 * dark));
        s.line(band, edge);
      }
      [...SEQUENCE].forEach((letter, k) => {
        const x = place(k);
        const [top, foot] = [0, NARROW].map((phase) => -0.93 * R * Math.cos(angle(x) + phase));
        const seam = lerp(top, foot, 'AG'.includes(letter) ? 0.57 : 0.43);
        const found = k >= SWITCH && k < SWITCH + 6 ? move(read - HALF - x, 0, 14) : 0;
        const hue = s.mix('ink', 'seal', found);
        s.fill(box(x - RISE / 2, top, RISE, foot - top), 'paper');
        for (const [base, from, to] of [[letter, top, seam], [PAIR[letter], seam, foot]]) {
          const plate = box(x - 12.5, from, 25, to - from);
          s.fill(plate, s.mix('paper', hue, TONE[base] * dark));
          s.line(plate, { ...edge, stroke: s.mix('faint', hue, dark) });
          const shown = Math.abs(x - at) < HALF && x > 24 && x < 610;
          if (shown) s.text(base, x, (from + to) / 2 + 8.5, { size: 25, anchor: 'middle', fill: TONE[base] > 0.5 ? 'paper' : hue, alpha: dark });
        }
      });
      for (const { band, threads } of ribbons.filter(({ front }) => front)) {
        s.line(band, { close: true, w: 7, stroke: 'paper' });
        s.fill(band, s.tint(dark));
        s.line(band, { ...edge, w: 1.4 });
        for (const thread of threads) s.line(thread, { stroke: 'paper', w: 1.5, alpha: dark });
      }
    };

    s.group({ at: [0, 218], turn: -0.14 }, () => {
      if (read < 700 || on < 0.01) helix(0);
      if (on >= 0.01) s.group({ clip: box(-90, -160, read + 90, 320) }, () => helix(on));

      // The reader: a wire for each letter, a turn on each wire, then a ladder of pairs.
      const ink = s.mix('faint', 'ink', on);
      s.group({ at: [at, R + 17] }, () => {
        const wires = Array.from({ length: 6 }, (_, k) => (k - 2.5) * RISE);
        s.lines(wires.map((x) => [[x, 0], [x, 74]]), { w: 2, stroke: ink });
        for (const x of wires) s.fill(box(x - 7.5, 14, 15, 15), ink);
        wires.slice(1).forEach((x, k) => {
          const pair = [[x - RISE, 43 + 16 * (k % 2)], [x, 43 + 16 * (k % 2)]];
          s.line(pair, { w: 2, stroke: ink });
          s.dots(pair, 4.2, ink);
        });
        for (const y of [0, -2 * R - 34]) s.line([[-HALF - 7, y], [HALF + 7, y]], { w: 6, stroke: ink });
        for (const x of [-HALF, HALF]) s.line([[x, 0], [x, -2 * R - 34]], { w: 2, stroke: ink });
      });
    });
    // Between two loops the pencil is put away and drawn again.
    const blank = again ? 1 - move(t, 16.5, 0.5) : move(t, 16.25, 0.25);
    s.fill(box(0, 0, 640, 400), 'paper', { alpha: blank });
  },
};
