import { W, between, box, curve, lerp, move } from '../geometry.js';

/**
 * H-cGQE, on H₂ at 0.74 Å. The strips are the fifteen Pauli terms of its
 * Hamiltonian and the four words are the circuit the model recorded, both from
 * the project's public archive. The land is the energy of that circuit as its
 * first angle turns, computed here; the ball starts at Hartree–Fock and stops
 * at the recorded 0.147 mHa. The order in which things happen is a schematic.
 */
const TERMS = [
  ['IIII', -0.09706627], ['ZIII', 0.17141283], ['IZII', 0.17141283], ['IIZI', -0.22343154], ['IIIZ', -0.22343154],
  ['ZZII', 0.16868898], ['ZIZI', 0.12062523], ['ZIIZ', 0.16592785], ['IZZI', 0.16592785], ['IZIZ', 0.12062523],
  ['IIZZ', 0.17441288], ['YXXY', 0.04530262], ['YYXX', -0.04530262], ['XXYY', -0.04530262], ['XYYX', 0.04530262],
];
const WORDS = ['YXXY', 'IZII', 'IZII', 'IZIZ'];
const RECORDED = 0.147;

/** Sixteen complex amplitudes; a Pauli word flips some bits and turns some phases. */
function act(word, state) {
  const next = state.map(() => [0, 0]);
  state.forEach(([re, im], b) => {
    let to = b;
    let quarter = 0;
    [...word].forEach((letter, q) => {
      const bit = 1 << (3 - q);
      const one = (b & bit) !== 0;
      if (letter === 'X' || letter === 'Y') to ^= bit;
      if (letter === 'Y') quarter += one ? 3 : 1;
      if (letter === 'Z' && one) quarter += 2;
    });
    next[to] = [[re, im], [-im, re], [-re, -im], [im, -re]][quarter % 4];
  });
  return next;
}

function turn(word, angle, state) {
  const image = act(word, state);
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return state.map(([re, im], b) => [c * re - s * image[b][1], c * im + s * image[b][0]]);
}

/**
 * Two electrons in the two lowest orbitals, then the four words. The Z words
 * set the phase between the two configurations the first word mixes; an eighth
 * of a turn each is the most they can do for it, and `phase` is how much of
 * that they have done.
 */
function energy(angle, phase = 1) {
  const angles = [angle, (phase * Math.PI) / 8, (phase * Math.PI) / 8, 0];
  const start = Array.from({ length: 16 }, (_, b) => [b === 0b1100 ? 1 : 0, 0]);
  const state = WORDS.reduce((now, word, k) => turn(word, angles[k], now), start);
  return TERMS.reduce((sum, [word, weight]) => {
    const image = act(word, state);
    return sum + weight * state.reduce((t, [re, im], b) => t + re * image[b][0] + im * image[b][1], 0);
  }, 0);
}

// One angle makes a sinusoid, so three samples give its floor and where it is.
const [e0, e1, e2] = [0, Math.PI / 4, Math.PI / 2].map((angle) => energy(angle));
const mean = (e0 + e2) / 2;
const depth = Math.hypot((e0 - e2) / 2, e1 - mean);
const best = Math.atan2(mean - e1, (e2 - e0) / 2) / 2;
const above = (angle, phase) => 1000 * (energy(angle, phase) - (mean - depth));
const stop = best - Math.acos(1 - RECORDED / 1000 / depth) / 2;

// The exact energy is sea level, and a millihartree is 7.8 units above it.
const HOME = 138;
const FLOOR = 340;
const SEA = 352;
const height = (mha) => SEA - 7.8 * mha;
const across = (angle) => HOME + ((FLOOR - HOME) * angle) / best;
const profile = (phase) => curve((x) => [x, height(above(((x - HOME) / (FLOOR - HOME)) * best, phase))], -8, W + 8, 96);
const START = height(above(0));

const ROPE = 15;
const WIRES = [84, 105, 126, 147];
const strip = (k) => 190 + 20 * k;
const column = (k) => 240 + 72 * k;
const BALL = 13;
const RIPPLES = [[30, 360, 52], [96, 360, 120], [240, 360, 46], [312, 360, 34], [60, 368, 70], [176, 368, 84], [300, 368, 30], [24, 377, 40], [120, 377, 56], [226, 377, 26], [74, 387, 36]].map(([x, y, long]) => [[x, y], [x + long, y]]);

export default {
  id: 'molecule-to-circuit',
  seconds: 15,
  still: 12.6,
  beats: [
    { at: 0, say: 'A hydrogen molecule comes down to fifteen terms.' },
    { at: 2, say: 'A Transformer reads them all each time it writes an operator on the wires.' },
    { at: 6.4, say: 'Two Z operators shift a phase, and the flat ground opens into a valley.' },
    { at: 8.6, say: 'The state slides down from Hartree–Fock, the usual first guess.' },
    { at: 11.2, say: 'It stops 0.147 millihartree above the line no circuit can go below.' },
  ],
  small: { at: [0, 20] },

  setup: () => [0.45, 0.72, 1].map(profile),

  draw(s, t, [far, middle, near]) {
    const on = 1 - move(t, 14.1, 0.9);
    const open = move(t, 6.4, 2) * on;
    const opened = (land) => land.map(([x, y]) => [x, lerp(START, y, open)]);
    const block = (land) => [...land, [W + 8, SEA], [-8, SEA]];
    const ink = (p) => s.mix('faint', 'ink', p * on);

    s.wash(box(-8, -40, W + 16, 200), [[0, -10], s.tint(0.42)], [[0, 120], 'paper']);
    // The same valley with the Z words turned less far: the ridges behind.
    s.fill(block(opened(far)), s.tint(0.1));
    s.fill(block(opened(middle)), s.tint(0.28));

    // Fifteen terms hang from a rope across the gorge, solid where they add.
    s.line([[-8, ROPE], [W + 8, ROPE]], { w: 1.4, stroke: s.tint(0.8) });
    // The molecule, two atoms close enough to share: a moon, so pale on either stock.
    for (const x of [122, 142]) s.dot([x, 38], 15, s.stock === 'dark' ? 'ink' : 'paper');
    TERMS.forEach(([, weight], k) => {
      const shown = move(t, 0.3 + 0.09 * k, 0.6) * on;
      const size = [strip(k) - 5, ROPE, 10, Math.abs(weight) * 165];
      s.shape((pen) => pen.rect(...size), { fill: weight > 0 ? s.mix('paper', 'ink', shown) : 'paper', stroke: ink(shown), w: 1.5, join: 'miter' });
    });

    for (const y of WIRES) s.line([[-8, y], [W + 8, y]], { w: 1.4, stroke: s.tint(0.8) });
    const words = WORDS.map((word, k) => ({
      word,
      x: column(k),
      begun: 2 + 1.05 * k,
      used: [...word].flatMap((letter, q) => (letter === 'I' ? [] : [q])),
    }));
    // To write one operator the model reads every term: a thread from each, let go once it is set.
    for (const { x, begun, used } of words) {
      const [drawn, dropped] = [move(t, begun, 0.6), move(t, begun + 0.7, 0.5)];
      const head = [x, WIRES[used[0]] - 10];
      TERMS.forEach(([, weight], n) => {
        const from = [strip(n), ROPE + Math.abs(weight) * 165];
        const bend = [from[0], head[1]];
        if (drawn > dropped) s.line(curve((u) => between(between(from, bend, u), between(bend, head, u), u), dropped, drawn, 14), { stroke: 'muted', w: 1.2 });
      });
    }
    for (const { word, x, begun, used } of words) {
      const set = move(t, begun + 0.5, 0.45) * on;
      s.line([[x, WIRES[used[0]]], [x, WIRES[used.at(-1)]]], { stroke: ink(set) });
      // The two that shift the phase make a quarter turn while the valley opens.
      const phase = word === 'IZII' ? open : 0;
      for (const q of used) {
        const solid = word[q] !== 'Z';
        s.group({ at: [x, WIRES[q]], turn: (Math.PI / 2) * phase }, () => {
          const half = 9.5 + 3 * Math.sin(Math.PI * phase);
          s.shape((pen) => pen.rect(-half, -half, 2 * half, 2 * half), { fill: solid ? s.mix('paper', 'ink', set) : 'paper', stroke: ink(set), w: 2 + 1.5 * Math.sin(Math.PI * phase), join: 'miter' });
        });
        s.text(word[q], x, WIRES[q] + 6.3, { size: 18, anchor: 'middle', fill: solid ? 'paper' : 'ink', alpha: set });
      }
    }

    // The land itself: a solid block with its folded strata cut out of it.
    const land = opened(near);
    s.wash(block(land), [[0, 210], 'ink'], [[0, SEA], s.tint(0.8)]);
    s.group({ clip: block(land) }, () => {
      for (let k = 1; k < 13; k += 1) s.line(land.map(([x, y]) => [x, y + 6 * k + 1.7 * k * k]), { stroke: 'paper', w: 1.3, alpha: 0.6 - 0.035 * k });
    });
    s.line(land, { w: 2.4 });
    s.line([[-8, SEA], [W + 8, SEA]], { stroke: 'seal', w: 3 });
    s.lines(RIPPLES, { stroke: s.tint(0.3), w: 1.5 });

    // A ball rests against the slope, so its middle is off the line by its radius.
    const rest = (angle) => {
      const at = [across(angle), lerp(START, height(above(angle)), open)];
      const next = [across(angle + 0.001), lerp(START, height(above(angle + 0.001)), open)];
      const long = Math.hypot(next[0] - at[0], next[1] - at[1]);
      return [at[0] + ((BALL + 1) * (next[1] - at[1])) / long, at[1] - ((BALL + 1) * (next[0] - at[0])) / long];
    };
    s.dot(rest(0), BALL - 1, 'paper', { stroke: 'ink' });
    s.text('Hartree–Fock', HOME + 36, START - 6);
    s.dot(rest(stop * move(t, 8.6, 2.4) * on), BALL, 'ink');

    s.text('exact', W - 24, SEA + 29, { anchor: 'end', fill: 'seal' });
    s.text('0.147 mHa above', W - 98, SEA + 29, { anchor: 'end', alpha: move(t, 11, 0.7) * on });
  },
};
