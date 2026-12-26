import { box, clamp, curve, lerp, move, random, ring } from '../geometry.js';

/**
 * An endoscopic submucosal dissection as a hand-scroll. The stomach wall runs
 * through it in section, like a coast, and one growth is drawn five times over,
 * as the old scrolls repeat a figure along one landscape. A round gaze rides
 * along, and a ribbon is woven under it, one weave to a phase. All of it is
 * drawn by hand: no operation, no timing and no output of the model is in it.
 * The names are the four classes of the AI-Endo dataset (PMC10590425). Idle is
 * its word for a pause to change tools or move the endoscope, and its labels
 * stop once the growth is out, so the last growth is still held at one end.
 */
const SECONDS = 16.8;
const STEP = 176; // along the scroll, from one state of the growth to the next
const [FROM, TO] = [-240, 940];
const [LEFT, RIGHT, TOP, FOOT] = [46, 594, 50, 300];
const [LAND, ROCK, SKIN] = [218, 254, 15];
const [EYE, R] = [174, 108];
const [HEM, DEEP] = [312, 42];
const [DOUBT, WAVER] = [3 * STEP, 82.5]; // where one phase runs into the next, and how far either side
const [CUT, EDGE] = [62, 49]; // the knife goes round between these, either side of the growth
/** How far the fluid holds the land up at each state, and what the knife has opened. */
const RISE = [0, 56, 58, 56, 54];
const OPEN = [...[2, 3, 4].flatMap((k) => [-55, k < 4 ? 55 : 64].map((side) => [k * STEP + side, 8, 20])), [DOUBT - 20, 36, 13], [4 * STEP - 18, 36, 18]];

const bump = (x, at, wide, sharp) => Math.exp(-(Math.abs((x - at) / wide) ** sharp));
const top = (x) => LAND + 2.5 * Math.sin(x / 41 + 1) - RISE.reduce((sum, up, k) => sum + up * bump(x, k * STEP, 64, 3.6), 0);
const rock = (x) => ROCK + 3 * Math.sin(x / 63) + 1.5 * Math.sin(x / 23);
const bed = (x) => top(x) + SKIN - 2 + OPEN.reduce((sum, [at, wide, deep]) => sum + deep * bump(x, at, wide, 2), 0);

/** The lining from `a` to `b`: its outline, its lips rounded, and the pits in it. */
const lining = (a, b) => [0, 1].flatMap((under) => {
  const side = curve((x) => [x, top(x) + SKIN * under + (x === a || x === b ? 4 - 8 * under : 0)], a, b, Math.ceil((b - a) / 5));
  return under ? side.reverse() : side;
});
const pits = (a, b) => curve((x) => [[x, top(x) + 4], [x + 0.6, top(x) + 7 + 4 * Math.abs(Math.sin(x * 1.7))]], a + 4, b - 4, Math.round((b - a) / 4.6));
/** The growth is a clump of domes, each with rings cut in it, between two of the marks set round it. */
const DOMES = [[0, 27, 34], [-24, 17, 21], [25, 16, 20], [-11, 14, 15], [13, 13, 14]];
const dome = (c, [at, wide, tall], size) => curve((a) => [c + at - size * wide * Math.cos(a), top(c + at) + 5 - (tall + 5) * size * Math.sin(a)], 0, Math.PI, 16);

function landscape() {
  const parts = [];
  const add = (points, style) => {
    const across = points.flat(style.many ? 1 : 0).map(([x]) => x);
    parts.push({ points, style, from: Math.min(...across), to: Math.max(...across) });
  };
  const wall = (a, b, turned = (p) => p) => {
    add(lining(a, b).map(turned), { fill: 'paper', stroke: 'ink', w: 2.4 });
    add(pits(a, b).map((pair) => pair.map(turned)), { many: true, w: 1.5 });
  };
  const growth = (c, turned = (p) => p) => {
    add(ring([c - 46, top(c - 46) - 3], 4, 0, 6, 12).map(turned), { fill: 'ink' });
    add(ring([c + 46, top(c + 46) - 3], 4, 0, 6, 12).map(turned), { fill: 'ink' });
    for (const each of DOMES) {
      add(dome(c, each, 1).map(turned), { fill: 'ink', stroke: 'paper', w: 1.8 });
      for (const size of each[0] ? [0.7, 0.4] : [0.82, 0.64]) add(dome(c, each, size).map(turned), { stroke: 'paper', w: 1.5 });
    }
  };
  /** The growth on its own piece of lining, cut loose, leaning on its right end. */
  const loose = (k, lean) => {
    const [px, py] = [2 * STEP + EDGE, top(2 * STEP + EDGE) + SKIN];
    const turned = ([x, y]) => [
      px + (k - 2) * STEP + (x - px) * Math.cos(lean) - (y - py) * Math.sin(lean),
      py + (x - px) * Math.sin(lean) + (y - py) * Math.cos(lean),
    ];
    wall(2 * STEP - EDGE, 2 * STEP + EDGE, turned);
    growth(2 * STEP, turned);
  };
  for (const k of [2, 3, 4, 5]) wall(k === 2 ? FROM : (k - 1) * STEP + CUT, k === 5 ? TO : k * STEP - CUT);
  growth(0);
  growth(STEP);
  loose(2, 0);
  loose(3, 0.17);
  loose(4, 0.24);
  return parts;
}

/** The tools, each from the top of the scroll to its tip, and how much of it is bare wire. */
const TOOLS = [
  [[-104, 0], [-104, 110], [-62, 150], [-47, 208], 14],
  [[STEP - 112, 0], [STEP - 112, 120], [STEP - 92, 170], [STEP - 34, 204], 34],
  [[2 * STEP - 100, 0], [2 * STEP - 106, 110], [2 * STEP - 62, 120], [2 * STEP - 55, 208], 24],
  [[DOUBT - 78, 0], [DOUBT - 112, 120], [DOUBT - 84, 200], [DOUBT - 14, 196], 40],
  [[4 * STEP - 84, 0], [4 * STEP - 88, 50], [4 * STEP - 80, 80], [4 * STEP - 62, 106], 8], // drawn back, its wire in
];
const bezier = ([a, b, c, d]) => curve((v) => [0, 1].map((n) => (1 - v) ** 3 * a[n] + 3 * v * (1 - v) ** 2 * b[n] + 3 * v * v * (1 - v) * c[n] + v ** 3 * d[n]), 0, 1, 24);

/** Which state the gaze is at: a run to the end and back, then one at a time. */
const state = (t) => 4 * (move(t, 0.4, 2) - move(t, 2.4, 1.7) - move(t, 15.1, 1.7)) + move(t, 5.6, 0.9) + move(t, 7.1, 0.9) + move(t, 8.6, 1) + move(t, 12.8, 1.1);

const mist = (x, y, wide, tall) => [...ring([x + wide, y], tall, -Math.PI / 2, Math.PI / 2, 10), ...ring([x, y], tall, Math.PI / 2, 1.5 * Math.PI, 10)];
const DOTS = [0, 1, 2].flatMap((row) => curve((x) => [x + 7 * (row % 2), HEM + 8 + 13 * row], FROM, STEP / 2 - 9, Math.round((STEP / 2 - 9 - FROM) / 14)));

/** The four weaves, between `a` and `b` along the ribbon. */
const WEAVES = {
  marking: (s, a, b, ink) => s.dots(DOTS.filter(([x]) => x > a && x < b), 4.2, ink),
  injection(s, a, b, ink) {
    for (let row = 0; row < 5; row += 1) s.line(curve((x) => [x, HEM + 10 + 9 * row - 9 * Math.abs(Math.sin((Math.PI * (x + 12 * (row % 2))) / 24))], a, b, Math.round((b - a) / 3)), { stroke: ink, w: 2 });
  },
  dissection(s, a, b, ink) {
    s.shape((pen) => {
      for (let x = Math.floor(a / 15 - 3) * 15; x < b; x += 15) [[0, 1], [36, 0], [44.5, 0], [8.5, 1]].forEach(([u, v], c) => pen[c ? 'lineTo' : 'moveTo'](x + u, HEM + DEEP * v));
    }, { fill: ink });
  },
  idle(s, a, b, ink) {
    s.fill(box(a, HEM, b - a, DEEP), ink);
    s.shape((pen) => {
      for (let x = Math.ceil(a / 11) * 11, n = Math.ceil(a / 11); x < b; x += 11, n += 1) {
        for (const y of n % 2 ? [HEM + 21] : [HEM + 9, HEM + 33]) [[-4, 0], [0, -6], [4, 0], [0, 6]].forEach(([u, v], c) => pen[c ? 'lineTo' : 'moveTo'](x + u, y + v));
      }
    }, { fill: 'paper' });
  },
};
const NAMES = [['marking', FROM, STEP / 2], ['injection', STEP / 2, 1.5 * STEP], ['dissection', 1.5 * STEP, DOUBT + WAVER], ['idle', DOUBT + WAVER, TO]];

export default {
  id: 'phases',
  seconds: SECONDS,
  still: 11,
  beats: [
    { at: 0, say: 'First the model only watches, with parts hidden. Nothing is named.' },
    { at: 4.4, say: 'Then it reads in order and names each phase: marking, injection, dissection.' },
    { at: 8.6, say: 'Here dissection runs into idle. The ribbon wavers, then settles.' },
    { at: 12.8, say: 'The knife is drawn back and nothing is being cut. That is idle.' },
  ],

  setup() {
    const r = random(11);
    const covers = [];
    for (let n = 0; n < 120; n += 2) if (r() < 0.62) covers.push([FROM + 25 + 50 * Math.floor(n / 5), TOP + 25 + 50 * (n % 5)]);
    return { parts: landscape(), covers, tools: TOOLS.map((tool) => [bezier(tool), tool[4]]) };
  },

  draw(s, t, { parts, covers, tools }) {
    const k = state(t);
    const gaze = k * STEP;
    const eye = 236 + 39 * k;
    const slip = eye - gaze; // from the scroll's own measure to the sheet
    const [left, right] = [LEFT - slip, RIGHT - slip];
    const strip = curve((x) => x, left, right, 180);
    const outline = (points, style) => s.shape((pen) => points.forEach((p, n) => pen[n ? 'lineTo' : 'moveTo'](...p)), style);

    s.group({ clip: box(LEFT, TOP, RIGHT - LEFT, FOOT - TOP) }, () => {
      s.wash(box(LEFT, TOP, RIGHT - LEFT, 190), [[0, TOP], s.tint(0.62)], [[0, TOP + 180], s.tint(0.08)]);
      for (let x = 42 - STEP + slip; x < RIGHT; x += STEP) {
        if (x > LEFT - 80) for (const [dx, y, wide] of [[0, 70, 66], [-14, 85, 52]]) s.fill(mist(x + dx, y, wide, 8), 'paper');
      }
      s.shape((pen) => pen.arc(eye, EYE, R, 0, 2 * Math.PI), { fill: 'paper' });
      s.group({ at: [slip, 0] }, () => {
        outline([...strip.map((x) => [x, bed(x)]), [right + 8, FOOT], [left - 8, FOOT]], { fill: s.tint(0.2), stroke: 'ink', w: 2 });
        for (const f of [0.25, 0.45, 0.65, 0.84]) {
          s.line(strip.map((x) => {
            const deep = rock(x) - bed(x);
            return [x, bed(x) + deep * f + 0.05 * Math.max(0, deep - 20) * Math.sin(x / 5.2 + 7 * f)];
          }), { w: 1.5 });
        }
        s.fill([...strip.map((x) => [x, rock(x)]), [right + 8, FOOT], [left - 8, FOOT]]);
        [8, 17, 28].forEach((deep, n) => s.line(curve((x) => [x, rock(x) + deep + 2 * Math.sin(x / 31 + n)], FROM, TO, 90), { stroke: 'paper', w: 1.5, dash: [[90, 14, 30, 10], [50, 22, 120, 16], [140, 30]][n] }));
        for (const { points, style: { many, ...style }, from, to } of parts) {
          if (to < left || from > right) continue;
          if (many) s.lines(points.filter(([[x]]) => x > left - 8 && x < right + 8), style);
          else outline(points, style);
        }
        const thick = s.quiet ? 6.5 : 9;
        for (const [line, bare] of tools) {
          if (line.at(-1)[0] < left || line[0][0] > right) continue;
          const sheath = line.slice(0, -Math.round(bare / 8));
          s.line(line, { stroke: 'paper', w: 6 });
          s.line(line, { w: 2.6 });
          s.line(sheath, { stroke: 'paper', w: thick + 4, cap: 'butt' });
          s.line(sheath, { w: thick, cap: 'butt' });
        }
        for (const [x, y] of covers) {
          const size = 22 * Math.min(move(t, 0, 0.4), 1 - move(t, 2.4, 0.4), clamp((x - gaze) / 60 + 0.4));
          if (size > 0 && x > left - 25 && x < right + 25) s.shape((pen) => pen.rect(x - size, y - size, 2 * size, 2 * size), { fill: 'paper', stroke: 'ink', w: 1.4 });
        }
      });
    });
    const front = lerp(FROM, gaze + 84, move(t, 4, 1) - move(t, 16, 0.6));
    const doubt = move(t, 8.2, 0.4) - move(t, 11.2, 1.2);
    s.group({ clip: box(LEFT, HEM - 2, RIGHT - LEFT, DEEP + 4) }, () => s.group({ at: [slip, 0] }, () => {
      s.lines(curve((y) => [[left, y], [right, y]], HEM, HEM + DEEP, 6), { stroke: 'faint', w: 1.2 });
      if (front <= left) return;
      s.group({ clip: box(left, HEM, front - left, DEEP) }, () => {
        s.fill(box(left, HEM, front - left, DEEP), 'paper');
        for (const [name, a, b] of NAMES) if (b > left && a < right) {
          s.group({ clip: box(a, HEM, b - a, DEEP) }, () => WEAVES[name](s, Math.max(a, left - 24), Math.min(b, right + 24), 'ink'));
          s.line([[b, HEM], [b, HEM + DEEP]], { w: 2.6 });
        }
        // Between dissection and idle, two weaves contend for the ribbon.
        const [a, b] = [DOUBT - WAVER, DOUBT + WAVER];
        if (front > a && a < right) {
          const seam = curve((u) => [DOUBT + WAVER * u, HEM + DEEP / 2 - DEEP * clamp(lerp(7, 0.5, doubt) * u + 0.56 * doubt * Math.sin(9 * u - 2.2 * t) * (1 - u ** 4), -0.7, 0.7)], -1, 1, 60);
          const ink = s.mix('ink', 'seal', doubt);
          s.fill(box(a, HEM, b - a, DEEP), 'paper');
          s.group({ clip: box(a, HEM, b - a, DEEP) }, () => WEAVES.dissection(s, a, b, ink));
          s.group({ clip: [...seam, [b, HEM + DEEP], [a, HEM + DEEP]] }, () => WEAVES.idle(s, a, b, ink));
          s.line(seam, { stroke: 'paper', w: 6 });
          s.line(seam, { stroke: 'seal', w: 3 });
        }
        NAMES.forEach(([name], n) => {
          const x = [0, 1, 2, 4][n] * STEP;
          const half = 6 * name.length + 9; // a letter is 12 wide
          const alpha = clamp(Math.min(x - left - half - 16, right - half - 16 - x, front - x - half - 2) / 6);
          if (s.quiet || !alpha) return;
          s.fill(box(x - half, HEM + 7, 2 * half, 28), 'paper', { alpha });
          s.text(name, x, HEM + 27, { size: 20, anchor: 'middle', alpha });
        });
      });
      s.lines([HEM, HEM + DEEP].map((y) => [[left, y], [Math.min(front, right), y]]), { w: 2.6 });
      s.line([[front, HEM], [front, HEM + DEEP]], { w: 2.6 });
    }));

    // The gaze.
    s.shape((pen) => pen.arc(eye, EYE, R, 0, 2 * Math.PI), { stroke: 'paper', w: 7 });
    s.shape((pen) => pen.arc(eye, EYE, R, 0, 2 * Math.PI), { w: 2.6, stroke: 'ink' });

    // The rollers: one takes up what the other gives.
    [[LEFT, 15 + 1.7 * k], [RIGHT, 22 - 1.7 * k]].forEach(([x, r]) => {
      s.fill(box(x - 9, 24, 18, 352));
      s.lines([[[x - 9, 32], [x + 9, 32]], [[x - 9, 368], [x + 9, 368]]], { stroke: 'paper', w: 1.8 });
      s.line(box(x - r, 40, 2 * r, 320), { close: true, stroke: 'paper', w: 5 });
      s.fill(box(x - r, 40, 2 * r, 320));
      for (let n = 0; n < 5; n += 1) {
        const a = ((((n / 5) * Math.PI - slip / 40) % Math.PI) + Math.PI) % Math.PI;
        s.line([[x - r * Math.cos(a), 46], [x - r * Math.cos(a), 354]], { stroke: 'paper', w: 1.8 * Math.sin(a) });
      }
    });
  },
};
