/**
 * The drawings behind `make-schematics.mjs`: six loops, each a function of the
 * frame number, and one still, on a 640 by 400 sheet.
 *
 * Where a scene shows a quantity it is computed here from its definition, and
 * the comment above the scene says from what. The rest is a schematic, and the
 * scope line in `src/data/portfolio.js` says so.
 */
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const fontkit = createRequire(import.meta.url)('fontkit');
const FONT = fontkit.openSync(join(resolve(import.meta.dirname, '..'), 'public', 'fonts', 'ibm-plex-mono-400.woff2'));

export const W = 640;
export const H = 400;

const WASHI = '#f4f2ed';
const INK = '#1a237e';
const MUTED = '#535896';
const FAINT = '#c9cad9';
const SEAL = '#a8301b';

/* ------------------------------------------------------------- drawing */

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const lerp = (a, b, t) => a + (b - a) * t;

/** How far frame `i` is through a move that starts at `start` and lasts `length`. */
const move = (i, start, length) => ease(clamp((i - start) / length));

const mix = (a, b, t) => {
  const part = (hex, k) => parseInt(hex.slice(1 + 2 * k, 3 + 2 * k), 16);
  return `#${[0, 1, 2].map((k) => Math.round(lerp(part(a, k), part(b, k), t)).toString(16).padStart(2, '0')).join('')}`;
};

/** The first fraction `p` of a polyline, by length. */
function cut(pts, p) {
  if (p >= 1) return pts;
  const steps = pts.slice(1).map((b, k) => Math.hypot(b[0] - pts[k][0], b[1] - pts[k][1]));
  let left = steps.reduce((a, b) => a + b, 0) * p;
  const out = [pts[0]];
  for (let k = 0; k < steps.length; k += 1) {
    if (left <= steps[k]) {
      const t = steps[k] ? left / steps[k] : 0;
      out.push([lerp(pts[k][0], pts[k + 1][0], t), lerp(pts[k][1], pts[k + 1][1], t)]);
      return out;
    }
    left -= steps[k];
    out.push(pts[k + 1]);
  }
  return out;
}

/**
 * One sheet of a scene. For the small still on the home page `heavy` thickens
 * the line, `quiet` drops the lettering and `shift` centres what is left.
 */
export function sheet({ heavy = 1, quiet = false, shift = [0, 0] } = {}) {
  const parts = [];
  const at = (pts) => pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
  return {
    quiet,
    parts,
    line(pts, { p = 1, stroke = INK, w = 2, dash, fill = 'none', join: corner = 'round' } = {}) {
      if (p <= 0) return;
      const d = dash ? ` stroke-dasharray="${dash.map((n) => n * Math.sqrt(heavy)).join(' ')}"` : '';
      parts.push(`<polyline points="${at(cut(pts, p))}" fill="${fill}" stroke="${stroke}" stroke-width="${(w * heavy).toFixed(2)}" stroke-linecap="round" stroke-linejoin="${corner}"${d}/>`);
    },
    fill(pts, fill) {
      parts.push(`<polygon points="${at(pts)}" fill="${fill}"/>`);
    },
    dot([x, y], r, fill, stroke, w = 2) {
      parts.push(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(r * Math.sqrt(heavy)).toFixed(2)}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${w * heavy}"` : ''}/>`);
    },
    /** Lettering as outlines, because resvg cannot read the site's woff2. */
    text(string, x, y, px, { fill = INK, anchor = 'start', track = 0.04, always = false } = {}) {
      if (quiet && !always) return;
      const k = px / FONT.unitsPerEm;
      const { glyphs } = FONT.layout(string);
      const step = (g) => g.advanceWidth * k + px * track;
      const width = glyphs.reduce((sum, g) => sum + step(g), 0) - px * track;
      let cursor = x - { start: 0, middle: width / 2, end: width }[anchor];
      for (const g of glyphs) {
        const d = g.path.toSVG();
        if (d) parts.push(`<path d="${d}" fill="${fill}" transform="translate(${cursor.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(5)} ${(-k).toFixed(5)})"/>`);
        cursor += step(g);
      }
    },
    svg() {
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${WASHI}"/><g transform="translate(${shift.join(' ')})">${parts.join('')}</g></svg>`;
    },
  };
}

const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
const curve = (f, from, to, n = 80) => Array.from({ length: n + 1 }, (_, k) => f(lerp(from, to, k / n)));

/* ----------------------------------------------------------- the scenes */

/**
 * Dalton Mills. A mill in perspective, drawn from no photograph in
 * particular. Ten cameras stand in front of it; what they can see is inked as
 * each one fires, and what none of them can see is dashed in red.
 */
function daltonMills() {
  // A pinhole camera, up and to the right of the mill, looking down its length.
  const eye = [58, 18, -50];
  const target = [13, 8, 1];
  const focal = 800;
  const less = (a, b) => a.map((v, k) => v - b[k]);
  const dot = (a, b) => a.reduce((sum, v, k) => sum + v * b[k], 0);
  const unit = (a) => a.map((v) => v / Math.hypot(...a));
  const ahead = unit(less(target, eye));
  const level = Math.hypot(ahead[0], ahead[2]);
  const across = [ahead[2] / level, 0, -ahead[0] / level];
  const up = [(-ahead[1] * ahead[0]) / level, level, (-ahead[1] * ahead[2]) / level];
  const see = (p) => {
    const d = less(p, eye);
    const depth = dot(d, ahead);
    return [316 + (focal * dot(d, across)) / depth, 201 - (focal * dot(d, up)) / depth];
  };
  const shut = (pts) => [...pts, pts[0]].map(see);

  const LONG = 30;
  const DEEP = 11;
  const EAVES = 15;
  const RIDGE = 18.6;
  const pane = (u, y, arch) => {
    const w = 1.45;
    const h = arch ? 1.35 : 1.8;
    const head = arch
      ? Array.from({ length: 9 }, (_, k) => [u + w / 2 + (w / 2) * Math.cos((Math.PI * k) / 8), y + h + (w / 2) * Math.sin((Math.PI * k) / 8)])
      : [[u + w, y + h], [u, y + h]];
    return [[u, y], [u + w, y], ...head, [u, y]];
  };
  const front = [];
  const gable = [];
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 10; col += 1) front.push({ x: 3 * col + 1.5, pts: pane(3 * col + 0.78, 3 * row + 0.75, row === 4).map(([x, y]) => see([x, y, 0])) });
    for (let col = 0; col < 3; col += 1) gable.push(pane(3.3 * col + 1.42, 3 * row + 0.75, row === 4).map(([z, y]) => see([LONG, y, z])));
  }

  const slits = [[-4.6, 15.6], [-2.25, 15.6], [-3.42, 10.4], [-3.42, 5.6]].map(([x, y]) => pane(x, y, true).map(([u, v]) => see([u, v, -1.2])));

  const cameras = Array.from({ length: 10 }, (_, k) => {
    const x = -3 + 3.05 * k;
    const z = -9.6 - 5.4 * (k % 2) - [0, 0.8, 1, 0, 0.6, 1, 0, 0.8, 0.4, 0][k];
    const aim = 1.5 + 3 * k;
    const to = unit(less([aim, 5, 0], [x, 1.6, z]));
    const side = unit([to[2], 0, -to[0]]);
    const corner = (u, v) => [0, 1, 2].map((n) => [x, 1.6, z][n] + 2.1 * to[n] + 1.15 * u * side[n] + (n === 1 ? 0.85 * v : 0));
    return { apex: [x, 1.6, z], aim, plane: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)] };
  });
  const turn = [4, 0, 7, 2, 9, 5, 1, 8, 3, 6];
  const fired = (k) => 1 + 3 * turn.indexOf(k);
  const all = 1 + 3 * 10 + 4;

  return {
    name: 'dalton-mills',
    frames: 72,
    still: 68,
    tick: 80,
    hold: 3400,
    home: [6, 18],
    draw(i, s) {
      const kept = 1 - move(i, 68, 4);
      const ink = (p) => mix(FAINT, INK, p * kept);
      const red = (p) => mix(FAINT, SEAL, p * kept);
      const wall = (pts, p, options) => {
        s.fill(pts.map(see), WASHI);
        s.line(shut(pts), { stroke: FAINT, w: 1.4 });
        if (p > 0) s.line(shut(pts), { stroke: ink(1), w: 2.2, p, ...options });
      };
      const guess = (pts, p, w = 2.2) => {
        s.fill(pts, WASHI);
        s.line(pts, { stroke: FAINT, w: 1.2 });
        s.line(pts, { stroke: red(1), w, p, dash: [7, 5] });
      };
      const shown = move(i, all - 9, 12);
      const guessed = (k) => move(i, all + 6 + 2 * k, 14);

      // Chimney, tower, then the long block over both. A side that was guessed
      // goes down before the side that was seen, so a shared edge stays solid.
      const stack = (y, r) => [[19 - r, y, 18 - r], [19 + r, y, 18 - r], [19 + r, y, 18 + r]];
      const [c0, c1, c2] = stack(0, 2);
      const [d0, d1, d2] = stack(24, 1.4);
      guess(shut([c1, c2, d2, d1]), guessed(0));
      wall([c0, c1, d1, d0], shown);

      const foot = [[-5.4, 0, -1.2], [0, 0, -1.2], [0, 0, 4.2]];
      const top = foot.map(([x, , z]) => [x, 20, z]);
      const peak = [-2.7, 24.5, 1.5];
      guess(shut([foot[1], foot[2], top[2], top[1]]), guessed(1));
      guess(shut([top[1], top[2], peak]), guessed(1));
      wall([foot[0], foot[1], top[1], top[0]], shown);
      wall([top[0], top[1], peak], shown);
      for (const slit of slits) s.line(slit, { stroke: ink(shown), w: 1.8 });

      guess(shut([[0, EAVES, 0], [LONG, EAVES, 0], [LONG, RIDGE, DEEP / 2], [0, RIDGE, DEEP / 2]]), guessed(2));
      guess(shut([[LONG, 0, 0], [LONG, 0, DEEP], [LONG, EAVES, DEEP], [LONG, RIDGE, DEEP / 2], [LONG, EAVES, 0]]), guessed(3));
      gable.forEach((pts, k) => s.line(pts, { stroke: guessed(4) > k / gable.length ? red(1) : FAINT, w: 1.5, dash: [4, 3.5] }));
      wall([[0, 0, 0], [LONG, 0, 0], [LONG, EAVES, 0], [0, EAVES, 0]], shown);

      cameras.forEach((c, k) => {
        const flash = move(i, fired(k), 3) * (1 - move(i, fired(k) + 5, 5));
        if (flash > 0) for (const x of [c.aim - 4, c.aim + 4]) s.line([see(c.apex), see([x, 7, 0])], { stroke: mix(WASHI, MUTED, flash), w: 1.2 });
      });
      for (const w of front) {
        const seen = Math.max(...cameras.map((c, k) => (Math.abs(c.aim - w.x) < 3.2 ? move(i, fired(k) + 1, 4) : 0)));
        s.line(w.pts, { stroke: ink(seen), w: 1.8 });
      }

      cameras.forEach((c, k) => {
        const on = move(i, fired(k), 3);
        const apex = see(c.apex);
        const plane = c.plane.map(see);
        s.fill([apex, ...plane], WASHI);
        for (const corner of plane) s.line([apex, corner], { stroke: ink(on), w: 1.6 });
        s.line([...plane, plane[0]], { stroke: ink(on), w: 1.8, fill: WASHI });
      });

      if (s.quiet) return;
      s.line([[26, 370], [52, 370]], { stroke: ink(shown), w: 2.2 });
      s.text('seen in ten photographs', 62, 376, 18, { fill: ink(shown) });
      s.line([[492, 370], [518, 370]], { stroke: red(guessed(3)), w: 2.2, dash: [7, 5] });
      s.text('guessed', 614, 376, 18, { fill: red(guessed(3)), anchor: 'end' });
    },
  };
}

/**
 * H-cGQE, on H₂ at 0.74 Å. The bars are the fifteen Pauli terms of its
 * Hamiltonian and the four words are the circuit the model recorded, both
 * from the project's public archive. The curve is the energy of that circuit
 * as its first angle turns, computed here; the ball starts at Hartree–Fock and
 * stops at the recorded 0.147 mHa. The order in which things light up is a
 * schematic.
 */
function hCgqe() {
  const TERMS = [
    ['IIII', -0.09706627], ['ZIII', 0.17141283], ['IZII', 0.17141283], ['IIZI', -0.22343154], ['IIIZ', -0.22343154],
    ['ZZII', 0.16868898], ['ZIZI', 0.12062523], ['ZIIZ', 0.16592785], ['IZZI', 0.16592785], ['IZIZ', 0.12062523],
    ['IIZZ', 0.17441288], ['YXXY', 0.04530262], ['YYXX', -0.04530262], ['XXYY', -0.04530262], ['XYYX', 0.04530262],
  ];
  const WORDS = ['YXXY', 'IZII', 'IZII', 'IZIZ'];
  const RECORDED = 0.147;

  // Sixteen complex amplitudes; a Pauli word flips some bits and turns some phases.
  const act = (word, state) => {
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
  };
  const turn = (word, angle, state) => {
    const image = act(word, state);
    return state.map(([re, im], b) => [Math.cos(angle) * re - Math.sin(angle) * image[b][1], Math.cos(angle) * im + Math.sin(angle) * image[b][0]]);
  };
  // Two electrons in the two lowest orbitals, then the four words. The Z words
  // set the phase between the two configurations the first word mixes; an
  // eighth of a turn each is the most they can do for it.
  const HARTREE_FOCK = Array.from({ length: 16 }, (_, b) => [b === 0b1100 ? 1 : 0, 0]);
  const energy = (angle) => {
    const angles = [angle, Math.PI / 8, Math.PI / 8, 0];
    const state = WORDS.reduce((now, word, k) => turn(word, angles[k], now), HARTREE_FOCK);
    return TERMS.reduce((sum, [word, weight]) => {
      const image = act(word, state);
      return sum + weight * state.reduce((t, [re, im], b) => t + re * image[b][0] + im * image[b][1], 0);
    }, 0);
  };
  // One angle makes a sinusoid, so three samples give its floor and where it is.
  const [e0, e1, e2] = [energy(0), energy(Math.PI / 4), energy(Math.PI / 2)];
  const mean = (e0 + e2) / 2;
  const depth = Math.hypot((e0 - e2) / 2, e1 - mean);
  const best = Math.atan2(mean - e1, (e2 - e0) / 2) / 2;
  const above = (angle) => 1000 * (energy(angle) - (mean - depth));
  const stop = best - Math.acos(1 - RECORDED / 1000 / depth) / 2;

  const px = (angle) => 300 + ((angle + 0.05) / 0.33) * 314;
  const py = (error) => 336 - error * 4.6;
  const ground = (angle) => [px(angle), py(above(angle))];
  const well = curve(ground, -0.022, best * 2 + 0.022, 90);

  const rows = TERMS.map(([word, weight], k) => ({ word, weight, y: 60 + 17 * k }));
  const wires = [60, 94, 128, 162];
  const columns = [358, 430, 502, 574];
  const plates = [0, 1, 2, 3].map((k) => 178 + 19 * k);
  const say = (k) => 16 + 11 * k;

  return {
    name: 'h-cgqe-gic2026',
    frames: 96,
    still: 90,
    tick: 60,
    hold: 3400,
    home: [0, 0],
    draw(i, s) {
      const kept = 1 - move(i, 90, 6);
      const ink = (p, from = FAINT) => mix(from, INK, p * kept);

      s.line([[34, 29], [58, 29]], { stroke: ink(1), w: 2.2 });
      s.dot([34, 29], 6, WASHI, ink(1), 2);
      s.dot([58, 29], 6, WASHI, ink(1), 2);
      s.text('15 terms', 74, 35, 17, { fill: ink(1) });
      s.text('4 operators', 300, 35, 17, { fill: ink(1) });
      s.text('energy', px(best), 218, 17, { fill: ink(1), anchor: 'middle' });
      s.line([[256, 111], [286, 111]], { stroke: ink(1), w: 2 });
      s.line([[279, 104], [287, 111], [279, 118]], { stroke: ink(1), w: 2 });

      rows.forEach(({ word, weight, y }, k) => {
        const on = ink(move(i, 0.8 * k, 5));
        const length = Math.abs(weight) * 260;
        s.text(word, 26, y + 4.5, 12.5, { fill: on });
        s.line(box(68, y - 4, length, 8), { stroke: on, w: 1.4, fill: weight > 0 ? on : WASHI, join: 'miter' });
        s.line([[134, y], [plates[0], lerp(108, 250, k / 14)]], { stroke: FAINT, w: 1 });
      });

      plates.forEach((x, j) => {
        const lit = Math.max(...WORDS.map((_, k) => {
          const t = i - say(k) - 1.6 * j;
          return clamp(t / 2) * clamp((7 - t) / 3);
        }));
        s.line(box(x, 98, 10, 162), { stroke: ink(1), w: 2, fill: mix(WASHI, INK, lit * 0.9), join: 'miter' });
      });
      s.text('Transformer', 211, 288, 17, { anchor: 'middle' });

      wires.forEach((y, q) => {
        s.text('1100'[q], 300, y + 5.5, 16, { fill: ink(1) });
        s.line([[318, y], [614, y]], { stroke: ink(0.45), w: 1.5 });
      });
      WORDS.forEach((word, k) => {
        const on = move(i, say(k) + 7, 5);
        if (on <= 0) return;
        const used = [...word].flatMap((letter, q) => (letter === 'I' ? [] : [q]));
        const tone = mix(WASHI, INK, on * kept);
        if (used.length > 1) s.line([[columns[k], wires[used[0]]], [columns[k], wires[used.at(-1)]]], { stroke: tone, w: 2, p: on });
        for (const q of used) {
          s.line(box(columns[k] - 12, wires[q] - 12, 24, 24), { stroke: tone, w: 2, fill: WASHI, join: 'miter' });
          s.text(word[q], columns[k], wires[q] + 6, 17, { fill: tone, anchor: 'middle', track: 0, always: true });
        }
      });

      s.line([[300, py(0)], [614, py(0)]], { stroke: mix(FAINT, SEAL, kept), w: 1.8, dash: [7, 5] });
      s.text('exact', 614, py(0) - 10, 17, { fill: mix(FAINT, SEAL, kept), anchor: 'end' });
      s.line(well, { stroke: ink(1), w: 2.2 });
      s.dot(ground(0), 4.5, WASHI, ink(1), 1.8);
      s.text('Hartree–Fock', px(0) + 13, py(above(0)) + 6, 17, { fill: ink(1) });
      const fall = move(i, say(4) + 2, 18);
      s.dot(ground(lerp(0, stop, fall)), 6, ink(1));

      const back = move(i, 80, 9);
      const loop = [[px(stop), 350], [px(stop), 372], [211, 372], [211, 300]];
      s.line(loop, { stroke: FAINT, w: 1.6 });
      s.line(loop, { stroke: ink(1), w: 2, p: back });
      s.line([[205, 308], [211, 299], [217, 308]], { stroke: ink(clamp(back * 6 - 5)), w: 2 });
      s.text('reward', 226, 363, 17, { fill: ink(back) });
    },
  };
}

/**
 * Sample-based quantum diagonalisation, computed for the smallest model of an
 * atom on a metal: one orbital each, two electrons, four qubits. The bars are
 * its true ground state read through a 7% chance of error on every qubit. Only
 * strings with one electron of each spin can be right, and those four leave a
 * 4 × 4 matrix, whose diagonal is what the levels start from and whose
 * eigenvalues are where they end. None of this is the team's data.
 */
function sqdKrylov() {
  const [ATOM, REPULSION, HOP, FLIP] = [-1.2, 3, -0.8, 0.07];
  // Spin up on the first two qubits, spin down on the last two; atom before metal.
  const kept = ['0101', '0110', '1001', '1010'];
  const small = [
    [0, HOP, HOP, 0],
    [HOP, ATOM, 0, HOP],
    [HOP, 0, ATOM, HOP],
    [0, HOP, HOP, 2 * ATOM + REPULSION],
  ];
  // Jacobi: turn pairs of rows until nothing is left off the diagonal.
  const solve = (m) => {
    const a = m.map((row) => [...row]);
    const v = m.map((row, r) => row.map((_, c) => (r === c ? 1 : 0)));
    for (let sweep = 0; sweep < 40; sweep += 1) {
      for (let p = 0; p < 3; p += 1) {
        for (let q = p + 1; q < 4; q += 1) {
          const t = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]);
          const [c, d] = [Math.cos(t), Math.sin(t)];
          for (const row of [...a, ...v]) [row[p], row[q]] = [c * row[p] - d * row[q], d * row[p] + c * row[q]];
          for (let k = 0; k < 4; k += 1) [a[p][k], a[q][k]] = [c * a[p][k] - d * a[q][k], d * a[p][k] + c * a[q][k]];
        }
      }
    }
    return a.map((row, k) => ({ energy: row[k], weights: v.map((w) => w[k] ** 2) })).sort((x, y) => x.energy - y.energy);
  };
  const levels = solve(small);
  const strings = Array.from({ length: 16 }, (_, n) => n.toString(2).padStart(4, '0'));
  const seen = strings.map((string) => kept.reduce((sum, from, k) => {
    const wrong = [...string].filter((bit, q) => bit !== from[q]).length;
    return sum + levels[0].weights[k] * FLIP ** wrong * (1 - FLIP) ** (4 - wrong);
  }, 0));

  const rowY = (n) => 66 + 18.5 * n;
  const cell = (k) => 132 + 38 * k;
  const levelY = (energy) => 196 - 62 * energy;
  const before = small.map((row, k) => row[k]).sort((a, b) => a - b);

  return {
    name: 'sqd-krylov',
    frames: 78,
    still: 74,
    tick: 70,
    hold: 3400,
    draw(i, s) {
      const on = 1 - move(i, 74, 4);
      const ink = (p, from = FAINT) => mix(from, INK, p * on);
      const pick = move(i, 26, 8);

      s.text('samples', 26, 40, 18, { fill: ink(1) });
      strings.forEach((string, n) => {
        const right = kept.includes(string);
        const grown = move(i, 2 + n, 9);
        const tone = right ? ink(grown) : mix(ink(grown), FAINT, pick);
        s.text(string, 26, rowY(n) + 5, 14, { fill: tone });
        if (grown > 0) s.line(box(74, rowY(n) - 5, Math.max(1, 270 * seen[n] * grown * on), 10), { stroke: tone, w: 1.4, fill: right ? mix(WASHI, INK, grown * on) : WASHI, join: 'miter' });
      });

      const pull = move(i, 34, 12);
      s.text('4 × 4 matrix', 317, 40, 18, { fill: ink(1), anchor: 'middle' });
      s.line(box(238, 113, 158, 158), { stroke: ink(pull), w: 2, join: 'miter' });
      kept.forEach((string, k) => {
        const from = [82 + 270 * seen[strings.indexOf(string)], rowY(strings.indexOf(string))];
        s.line([from, [230, cell(k)]], { stroke: ink(pull * 0.6, WASHI), w: 1.4, p: pull });
        small[k].forEach((value, c) => {
          const size = 15.5 * Math.sqrt(Math.abs(value) / 1.2) * move(i, 40 + k + c, 8) * on;
          if (size > 0.4) s.line(box(260 + 38 * c - size, cell(k) - size, 2 * size, 2 * size), { stroke: INK, w: 1.8, fill: value > 0 ? INK : WASHI, join: 'miter' });
        });
      });

      const settle = move(i, 54, 14);
      s.text('energy levels', 531, 40, 18, { fill: ink(1), anchor: 'middle' });
      s.line([[404, 192], [440, 192]], { stroke: ink(move(i, 50, 5)), w: 2 });
      s.line([[433, 185], [441, 192], [433, 199]], { stroke: ink(move(i, 50, 5)), w: 2 });
      levels.forEach(({ energy }, k) => {
        const y = levelY(lerp(before[k], energy, settle));
        const lowest = k === 0 ? mix(ink(1), SEAL, settle * on) : ink(1);
        const shown = move(i, 48, 6) * on;
        if (shown > 0) s.line([[470, y], [592, y]], { stroke: mix(WASHI, lowest, shown), w: k === 0 ? 3 : 2.2 });
      });
      s.text('ground state', 531, levelY(levels[0].energy) + 26, 18, { fill: mix(WASHI, SEAL, settle * on), anchor: 'middle' });
    },
  };
}

/**
 * Shor's algorithm for 15, worked exactly. The dots are 7ˣ mod 15; the lower
 * bars are the chance of each reading of an eight-qubit register after the
 * inverse Fourier transform. Neither is the count from the competition run.
 */
function shorAlgorithm() {
  const values = Array.from({ length: 16 }, (_, x) => Number(7n ** BigInt(x) % 15n));
  const READINGS = 256;
  // The register holds every x at once, and each value of 7ˣ keeps one x in
  // every four, so a reading's chance is the square of that comb's transform.
  const chance = Array.from({ length: READINGS }, (_, reading) => {
    let [re, im] = [0, 0];
    for (let x = 0; x < READINGS; x += 4) {
      re += Math.cos((2 * Math.PI * x * reading) / READINGS);
      im += Math.sin((2 * Math.PI * x * reading) / READINGS);
    }
    return (4 * (re * re + im * im)) / READINGS ** 2;
  });

  const dotAt = (x) => [66 + 35.5 * x, 158 - 7.4 * values[x]];
  const barX = (reading) => 34 + (352 * reading) / READINGS;

  return {
    name: 'shor-algorithm',
    frames: 76,
    still: 72,
    tick: 70,
    hold: 3400,
    draw(i, s) {
      const on = 1 - move(i, 72, 4);
      const ink = (p, from = FAINT) => mix(from, INK, p * on);

      s.text('7', 26, 38, 18, { fill: ink(1) });
      s.text('x', 38, 30, 12, { fill: ink(1) });
      s.text('mod 15', 54, 38, 18, { fill: ink(1) });
      s.line([[26, 158], [614, 158]], { stroke: ink(1), w: 1.6 });
      values.forEach((value, x) => {
        const [cx, cy] = dotAt(x);
        const up = move(i, 1 + 1.4 * x, 6);
        s.line([[cx, 158], [cx, cy]], { stroke: ink(up), w: 1.6 });
        s.dot([cx, cy], 5.5, ink(up));
        if (x < 4) s.text(String(value), cx + 11, cy + (x ? 6 : 2), 16, { fill: ink(up) });
      });
      const [a] = dotAt(0);
      const [b] = dotAt(4);
      const span = move(i, 26, 8);
      const bracket = [[a, 168], [a, 178], [b, 178], [b, 168]];
      s.line(bracket, { stroke: FAINT, w: 1.6 });
      s.line(bracket, { stroke: ink(1), w: 2, p: span });
      s.text('it repeats every 4', b + 14, 185, 18, { fill: ink(span) });

      s.text('after the Fourier transform', 26, 238, 18, { fill: ink(1) });
      s.line([[26, 346], [394, 346]], { stroke: ink(1), w: 1.6 });
      const rise = move(i, 38, 10) * on;
      chance.forEach((p, reading) => {
        if (p > 1e-9) s.fill(box(barX(reading) - 3, 346 - 320 * p * rise, 6, 320 * p * rise), ink(rise));
      });
      ['0', '1/4', '1/2', '3/4'].forEach((label, k) => {
        s.text(label, barX(64 * k), 371, 17, { fill: ink(move(i, 44, 6)), anchor: 'middle' });
      });

      const first = move(i, 54, 5);
      const second = move(i, 57, 5);
      const last = move(i, 62, 6);
      s.text('gcd(48, 15) = 3', 614, 274, 16, { fill: ink(first), anchor: 'end' });
      s.text('gcd(50, 15) = 5', 614, 299, 16, { fill: ink(second), anchor: 'end' });
      s.text('15 = 3 × 5', 614, 346, 26, { fill: mix(FAINT, SEAL, last * on), anchor: 'end' });
    },
  };
}

/**
 * Gemma-Le. One camera and one sentence go in; a diffusion transformer of
 * twelve layers turns eight random points into eight steps for the arm. The
 * scene, the noise and the path are drawn, not logged.
 */
function gemmaLe() {
  const shoulder = [222, 116];
  const [upper, lower] = [92, 88];
  const rest = [150, 40];
  const grasp = [70, 113];
  // Eight steps along one smooth curve from rest to the cube.
  const steps = Array.from({ length: 8 }, (_, k) => {
    const t = k / 7;
    return [0, 1].map((n) => (1 - t) ** 2 * rest[n] + 2 * t * (1 - t) * [62, 34][n] + t ** 2 * grasp[n]);
  });
  const noise = [[-104, 72], [22, 84], [-58, -4], [96, 70], [-12, 92], [118, -22], [54, 4], [30, -66]];
  const reach = ([x, y]) => {
    const [dx, dy] = [x - shoulder[0], y - shoulder[1]];
    const far = Math.min(Math.hypot(dx, dy), upper + lower - 0.1);
    const bend = Math.acos((upper ** 2 + far ** 2 - lower ** 2) / (2 * upper * far));
    const turn = Math.atan2(dy, dx) + bend;
    return [shoulder[0] + upper * Math.cos(turn), shoulder[1] + upper * Math.sin(turn)];
  };
  const along = (t) => {
    const k = Math.min(6, Math.floor(t * 7));
    return [0, 1].map((n) => lerp(steps[k][n], steps[k + 1][n], t * 7 - k));
  };
  const table = (s, place, scale, hand, ink) => {
    const put = (pts) => pts.map(([x, y]) => [place[0] + scale * x, place[1] + scale * y]);
    const line = (pts, options) => s.line(put(pts), { ...options, w: (options.w ?? 2) * Math.max(scale, 0.75) });
    line([[4, 150], [238, 150]], { stroke: ink });
    line(box(58, 126, 24, 24), { stroke: ink, fill: WASHI, join: 'miter' });
    line([[118, 124], [124, 150], [162, 150], [168, 124]], { stroke: ink });
    line(box(210, 116, 24, 34), { stroke: ink, fill: WASHI, join: 'miter' });
    const elbow = reach(hand);
    line([shoulder, elbow, hand], { stroke: ink, w: 5 });
    for (const joint of [shoulder, elbow]) s.dot(put([joint])[0], 5.5 * scale, WASHI, ink, 2 * Math.max(scale, 0.75));
    line([[hand[0] - 9, hand[1] + 13], [hand[0] - 9, hand[1] + 1], [hand[0] + 9, hand[1] + 1], [hand[0] + 9, hand[1] + 13]], { stroke: ink, w: 2.6 });
  };

  return {
    name: 'vla-diffusion',
    frames: 82,
    still: 78,
    tick: 70,
    hold: 3000,
    draw(i, s) {
      const on = 1 - move(i, 78, 4);
      const ink = (p, from = FAINT) => mix(from, INK, p * on);

      // What goes in.
      const look = move(i, 1, 7);
      s.text('one camera', 26, 76, 17, { fill: ink(1) });
      s.line(box(26, 90, 168, 112), { stroke: ink(look), w: 2, join: 'miter' });
      table(s, [34, 96], 0.63, rest, ink(look));
      const heard = move(i, 6, 7);
      s.text('one instruction', 26, 260, 17, { fill: ink(1) });
      s.text('“put the cube', 26, 293, 17, { fill: ink(heard) });
      s.text('in the bin”', 36.9, 316, 17, { fill: ink(heard) });

      const feed = move(i, 12, 8);
      for (const [pts, name, x, y] of [
        [[[202, 146], [244, 146], [262, 172]], 'SigLIP', 204, 136],
        [[[202, 288], [244, 288], [262, 262]], 'Gemma 3', 195, 310],
      ]) {
        s.line(pts, { stroke: FAINT, w: 1.8 });
        s.line(pts, { stroke: ink(1), w: 2, p: feed * on });
        s.text(name, x, y, 15, { fill: ink(feed) });
      }

      // Twelve layers, swept once for every pass that is drawn.
      const clean = clamp((i - 20) / 30);
      for (let k = 0; k < 12; k += 1) {
        const sweep = clean > 0 && clean < 1 ? Math.max(0, 1 - Math.abs(((i - 20) * 2.4) % 16 - k) / 2.5) : 0;
        s.line(box(270 + 7.2 * k, 128, 3.4, 178), { stroke: ink(1), w: 1.5, fill: mix(WASHI, INK, sweep), join: 'miter' });
      }
      s.text('ScaleDP', 312, 334, 17, { fill: ink(1), anchor: 'middle' });

      // What comes out.
      const place = [372, 112];
      const put = ([x, y]) => [place[0] + x, place[1] + y];
      const gone = move(i, 54, 18);
      table(s, place, 1, gone > 0 ? along(gone) : rest, ink(1));
      const left = Math.cos((Math.PI / 2) * clean) ** 1.5;
      const points = steps.map(([x, y], k) => put([x + noise[k][0] * left * 0.62, y + noise[k][1] * left * 0.62]));
      const seal = mix(WASHI, SEAL, move(i, 16, 5) * on);
      if (clean >= 1) s.line(points, { stroke: seal, w: 1.8, dash: [2, 6] });
      points.forEach((point) => s.dot(point, 4.5, seal));
      s.text(clean < 1 ? `pass ${Math.max(1, Math.round(clean * 50))} of 50` : 'eight steps', 492, 308, 18, { fill: mix(FAINT, SEAL, move(i, 16, 5) * on), anchor: 'middle' });
    },
  };
}

/**
 * FET-VAE, the model in the MSc thesis. Each frame of a stitch becomes one
 * code: 128 numbers for content, 64 for motion and 3 for the gesture. A
 * Transformer continues the code and a decoder draws what it says. The stitch
 * and the values are invented; only the sizes are the model's.
 */
function fetVae() {
  const SEEN = 3;
  const COUNT = 6;
  const WIDE = 72;
  const across = (k) => 108 + 86 * k;

  // A curved needle turning through tissue, seen from the side.
  const stitch = (s, x, y, t, ink) => {
    const put = ([u, v]) => [x + u, y + v];
    const skin = curve((u) => [u, 37 + 2.2 * Math.sin(u / 9) + 3 * Math.exp(-(((u - 36) / 12) ** 2))], 3, 69, 30);
    const tailAt = lerp(5.9, 8, t);
    const round = (angle) => [36 + 17 * Math.cos(angle), 37 + 17 * Math.sin(angle)];
    const tail = round(tailAt);
    s.line(skin.map(put), { stroke: ink, w: 1.8 });
    s.line(curve(round, tailAt, tailAt + 2.3, 24).map(put), { stroke: ink, w: 2.4 });
    s.line(curve((v) => [lerp(tail[0], 62, v), lerp(tail[1], 8, v) - 7 * Math.sin(Math.PI * v)], 0, 1, 16).map(put), { stroke: ink, w: 1.1 });
    s.line([tail, [tail[0] + 12.4, tail[1] - 15.7]].map(put), { stroke: ink, w: 3.4 });
  };
  const values = (count, rate, shift, wobble) => Array.from({ length: count }, (_, n) => (0.5 + 0.5 * Math.sin(n * rate + shift + wobble * Math.sin(n * 1.7))) ** 1.6);
  // The scene stays the same, the motion does not, and the gesture hands over.
  const codes = Array.from({ length: COUNT }, (_, k) => ({
    content: values(32, 2.1, 0.4, 2),
    motion: values(16, 1.3, 0.9 * k, 1.4),
    gesture: [0.12, 1 - 0.17 * k, 0.05 + 0.18 * k],
  }));

  return {
    name: 'fetvae-prediction',
    frames: 78,
    still: 74,
    tick: 70,
    hold: 3400,
    home: [-39, -6],
    draw(i, s) {
      const on = 1 - move(i, 74, 4);
      const ink = mix(FAINT, INK, on);
      const arrow = (x, from, to, stroke) => {
        const back = to > from ? -5 : 5;
        s.line([[x, from], [x, to]], { stroke, w: 1.8 });
        s.line([[x - 4, to + back], [x, to], [x + 4, to + back]], { stroke, w: 1.8 });
      };

      codes.forEach(({ content, motion, gesture }, k) => {
        const x = across(k);
        const told = k >= SEEN;
        const base = told ? SEAL : INK;
        const start = told ? 26 + 13 * (k - SEEN) : 1 + 4 * k;
        const step = (after, length = 6) => move(i, start + after, length) * on;
        // Seen frames go down to a code; guessed ones come up from it.
        const frame = step(told ? 9 : 0);
        const code = step(told ? 3 : 6);
        const tone = (p) => mix(FAINT, base, p);

        s.line(box(x, 80, WIDE, 56), { stroke: tone(frame), w: 2, dash: told ? [5, 4] : undefined, join: 'miter' });
        if (frame > 0) stitch(s, x, 80, k / (COUNT - 1), mix(WASHI, base, frame));

        const strip = (list, y, w) => {
          const cell = w / list.length;
          if (code > 0) list.forEach((v, n) => s.fill(box(x + n * cell, y, cell + 0.2, 13), mix(WASHI, base, v * code)));
          s.line(box(x, y, w, 13), { stroke: tone(code), w: 1.4, join: 'miter' });
        };
        strip(content, 180, WIDE);
        strip(motion, 200, WIDE / 2);
        gesture.forEach((v, n) => s.line(box(x + 17 * n, 220, 13, 13), { stroke: tone(code), w: 1.4, fill: mix(WASHI, base, v * code), join: 'miter' }));

        const middle = x + WIDE / 2;
        if (told) {
          arrow(middle, 284, 246, tone(step(0, 5)));
          arrow(middle, 170, 144, tone(step(7, 5)));
        } else {
          arrow(middle, 144, 170, tone(step(4, 5)));
          arrow(middle, 246, 284, tone(step(12, 5)));
        }
      });

      s.line(box(108, 294, 502, 40), { stroke: ink, w: 2, join: 'miter' });
      s.text('Transformer', 359, 320, 18, { fill: ink, anchor: 'middle' });
      s.text('seen', across(0), 64, 18, { fill: ink });
      s.text('guessed', across(SEEN), 64, 18, { fill: mix(FAINT, SEAL, move(i, 26, 8) * on) });
      s.text('content', 97, 191, 15.5, { fill: ink, anchor: 'end' });
      s.text('motion', 97, 211, 15.5, { fill: ink, anchor: 'end' });
      s.text('gesture', 97, 231, 15.5, { fill: ink, anchor: 'end' });
    },
  };
}

/**
 * A still only: the bandwidth cliff from the CUDA write-up, for the home page.
 * Reads at 4, 8, 16 and 64 MB and at 4 GB, solid while they come from cache,
 * against the memory's rated 273 GB/s.
 */
function cudaCliff() {
  const reads = [978.15, 1219.3, 275.98, 211.56, 201.7];
  const y = (rate) => 340 - 0.225 * rate;
  return {
    name: 'cuda-blackwell',
    still: 0,
    home: [0, 0],
    draw(_, s) {
      s.line([[52, 340], [588, 340]]);
      reads.forEach((rate, k) => {
        const x = 72 + 104 * k;
        s.line(box(x, y(rate), 80, 340 - y(rate)), { fill: k < 2 ? INK : WASHI, join: 'miter' });
      });
      s.line([[52, y(273)], [588, y(273)]], { stroke: SEAL, dash: [7, 5] });
    },
  };
}

export const scenes = [daltonMills(), hCgqe(), sqdKrylov(), shorAlgorithm(), gemmaLe(), fetVae(), cudaCliff()];
