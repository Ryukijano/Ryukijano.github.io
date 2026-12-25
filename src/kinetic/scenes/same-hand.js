import { H, W, between, box, clamp, curve, distance, ease, hatch, lerp, move, random, ring } from '../geometry.js';

/**
 * What CatCon was for. Its ControlNet was shown a patch of another picture by
 * the same artist, and what came out of the noise was to look like the work of
 * the same hand. No model made this. The shapes, the way the lines should run
 * and where they swell are set down by hand below, and one engraver, `engrave`,
 * cuts both the patch and the picture by the same rules: lines a fixed distance
 * apart that follow the form, broad in the ink and fine in the light.
 */
const [GAP, STEP, LONG, SIDE] = [7, 3, 18.5, 164];
const [MOON, R, MIDDLE] = [[464, 158], 122, 462];
const [CORNER, BELOW, LARGE, CUTOUT] = [[30, 30], [30, 206], [156, 36], [286, 186]];
const PATCH = box(0, 0, SIDE, SIDE);

/** Smooth lines through a few points each, end to end. */
const smooth = (...runs) => runs.flatMap((p) => [
  ...p.slice(1).flatMap((c, k) => {
    const [a, b, d] = [p[Math.max(0, k - 1)], p[k], p[Math.min(p.length - 1, k + 2)]];
    return curve((t) => [0, 1].map((i) => b[i] + (t * (c[i] - a[i] + t * (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i] + t * (3 * b[i] - a[i] - 3 * c[i] + d[i])))) / 2), 0, 6 / 7, 6);
  }),
  p.at(-1),
]);
/** A line that winds inwards, one gap closer at every turn. */
const spiral = ([x, y], r) => curve((a) => [x + (r - 1.15 * a) * Math.cos(a), y + (r - 1.15 * a) * Math.sin(a)], 0, (r - 3) / 1.15, 2 * r);
const mirror = (points) => points.map(([x, y]) => [2 * MIDDLE - x, y]);

const FACE = smooth([[462, 171], [430, 165], [408, 150], [398, 128], [401, 100], [397, 70], [403, 36]], [[403, 36], [421, 50], [438, 71]], [[438, 71], [462, 67]]);
const HEAD = [...FACE, ...mirror(FACE).reverse()];
const EYE = smooth([[450, 126], [447, 113], [434, 104], [420, 113]], [[420, 113], [426, 127], [439, 132], [450, 126]]);
const EYES = [EYE, mirror(EYE)];
const MUZZLE = curve((a) => [MIDDLE + 19 * Math.cos(a), 145 + 12 * Math.sin(a)], 0, 6.2, 24);
const NOSE = [[454, 134], [470, 134], [462, 143]];
const WHISKERS = [[[444, 141], [388, 130]], [[443, 146], [384, 144]], [[444, 151], [390, 158]]];
const BODY = smooth(
  [[516, 150], [502, 163], [512, 192], [514, 226], [507, 260], [501, 288], [502, 304], [514, 313], [519, 326]],
  [[340, 326], [316, 312], [302, 280], [305, 240], [326, 202], [360, 175], [390, 162], [408, 150]],
);
const TAIL = smooth([[308, 298], [284, 305], [259, 300], [241, 279], [235, 250], [243, 225], [260, 208], [263, 197], [252, 193], [227, 211], [213, 246], [217, 284], [240, 314], [274, 326], [308, 326], [334, 322]]);
const HAUNCH = ring([368, 268], 53);
const FOOT = smooth([[340, 326], [350, 314], [376, 307], [408, 306], [426, 312], [433, 326]]);
const LEG = smooth([[463, 238], [473, 264], [475, 296], [472, 326]]);
const SWELL = curve((x) => [x, 372 + 4 * Math.sin(x / 34)], 616, 24, 60);

const OUTER = smooth([[-7, 119], [26, 84], [62, 48], [101, 33], [139, 48], [153, 81], [141, 111], [116, 118], [101, 103]]);
const INNER = smooth([[101, 103], [114, 102], [124, 90], [119, 74], [101, 68], [82, 84], [77, 112], [95, 139], [128, 150], [172, 143]]);
const WAVE = [...OUTER, ...INNER, [172, 172], [-7, 172]];

/** The strokes that shade some shapes, each shape laid over the ones before it. */
function engrave(shapes) {
  const r = random(5);
  const owner = new Uint8Array(W * H);
  const cell = (x, y) => Math.floor(y) * W + Math.floor(x);
  shapes.forEach(({ shape, rim = 2.6 }, k) => {
    for (const [[from, y], [to]] of hatch(shape, 2, 0)) for (let x = from; x < to; x += 1) owner[cell(x, y)] = owner[cell(x, y + 1)] = k + 1;
    // Lines keep clear of every edge, by less than half the width of a broad one.
    shape.forEach((a, j) => {
      const b = shape[(j + 1) % shape.length];
      for (let far = 0; far < 1; far += 2 / distance(a, b)) {
        const [x, y] = between(a, b, far);
        for (let v = -rim; v <= rim; v += 1) for (let u = -rim; u <= rim; u += 1) if (u * u + v * v <= rim * rim) owner[cell(x + u, y + v)] = 0;
      }
    });
  });

  return shapes.flatMap(({ guides = [], tone }, k) => {
    // Which way a line runs at a point: the way the nearest guides run.
    const pull = guides.flatMap((line) => line.slice(1).map((b, j) => {
      const [u, v] = [b[0] - line[j][0], b[1] - line[j][1]];
      const long = Math.hypot(u, v) + 0.01;
      return [b[0] - u / 2, b[1] - v / 2, (u * u - v * v) / long, (2 * u * v) / long];
    }));
    const flow = (x, y) => {
      let [a, b] = [0, 0];
      for (let j = 0; j < pull.length; j += 1) {
        const p = pull[j];
        const [dx, dy] = [x - p[0], y - p[1]];
        const near = dx * dx + dy * dy + 20;
        a += p[2] / (near * near);
        b += p[3] / (near * near);
      }
      return Math.atan2(b, a) / 2;
    };
    const laid = new Map();
    const key = (x, y) => Math.floor(x / GAP) * 999 + Math.floor(y / GAP);
    const close = (p, x, y, room) => (p[0] - x) ** 2 + (p[1] - y) ** 2 < room * room;
    const free = (x, y, room) => {
      if (owner[cell(x, y)] !== k + 1) return false;
      for (let u = -GAP; u <= GAP; u += GAP) for (let v = -GAP; v <= GAP; v += GAP) for (const p of laid.get(key(x + u, y + v)) ?? []) if (close(p, x, y, room)) return false;
      return true;
    };
    const follow = (seed, turn) => {
      const line = [];
      let [[x, y], way] = [seed, turn];
      for (let n = 0; n < 300; n += 1) {
        const next = flow(x + Math.cos(way), y + Math.sin(way));
        way = Math.cos(next - way) < 0 ? next + Math.PI : next;
        [x, y] = [x + STEP * Math.cos(way), y + STEP * Math.sin(way)];
        if (!free(x, y, 0.79 * GAP) || (n > 4 && close(seed, x, y, 0.8 * GAP))) break;
        if (line.some((p, j) => j < n - 4 && close(p, x, y, 0.8 * GAP))) break;
        line.push([x, y]);
      }
      return line;
    };

    // Start beside the guides, then beside each new line, then anywhere there is room.
    const seeds = [];
    if (tone) for (let y = H; y > 0; y -= 7) for (let x = W - 10; x > 0; x -= 7) if (owner[cell(x, y)] === k + 1) seeds.push([x, y]);
    const beside = (line, far) => line.slice(1).forEach(([x, y], j) => {
      const long = distance(line[j], [x, y]) || 1;
      for (const d of [far / long, -far / long]) seeds.push([x - d * (y - line[j][1]), y + d * (x - line[j][0])]);
    });
    guides.forEach((line) => beside(line, 3.7));
    const strokes = [];
    while (seeds.length) {
      const seed = seeds.pop();
      if (!free(...seed, 0.92 * GAP)) continue;
      const turn = flow(...seed);
      const line = [...follow(seed, turn + Math.PI).reverse(), seed, ...follow(seed, turn)];
      const whole = line.length - 1;
      if (whole < 3) continue;
      for (const p of line) {
        if (!laid.has(key(...p))) laid.set(key(...p), []);
        laid.get(key(...p)).push(p);
      }
      beside(line, GAP);
      const pieces = Math.max(1, Math.round((whole * STEP) / LONG));
      let a = 0;
      for (let j = 1; j <= pieces; j += 1) {
        const b = j < pieces ? Math.round((whole * (j + 0.7 * r() - 0.35)) / pieces) : whole;
        const [from, at, to] = [a, (a + b) >> 1, b].map((n) => line[n].map((v) => Math.round(4 * v) / 4));
        const half = [0, 1].map((i) => (to[i] - from[i]) / 2);
        strokes.push({ at, half, bend: [0, 1].map((i) => at[i] - from[i] - half[i]), w: tone(...at) });
        a = b;
      }
    }
    return strokes;
  });
}

const lit = (x, y, a, b, rx, ry) => Math.exp(-(((x - a) / rx) ** 2) - ((y - b) / ry) ** 2);

function make() {
  const patch = engrave([
    { shape: box(-7, -7, 178, 178), rim: 0, guides: [[[-7, 14], [100, 6], [172, 14]], OUTER, INNER, spiral([101, 87], 15)], tone: (x, y) => 2.4 - y / 120 },
    { shape: WAVE, guides: [OUTER, INNER], tone: (x, y) => 6.2 - 3 * lit(x, y, 62, 74, 22, 22) },
  ]);
  // Half a face, and the other half is its reflection.
  const face = engrave([
    { shape: HEAD, guides: [HEAD, EYE, [[462, 134], [462, 100]]], tone: (x, y) => 6.2 - 2.4 * lit(x, y, 462, 92, 22, 12) },
    { shape: EYE },
    { shape: MUZZLE },
    { shape: box(463, 0, 99, 200), rim: 0 },
  ]);
  const picture = [
    ...engrave([
      { shape: box(24, 24, 592, 304), rim: 2, guides: [[[24, 322], [616, 322]], [[24, 30], [616, 30]], ring(MOON, R), spiral([84, 190], 53), spiral([262, 98], 53)], tone: (x, y) => 3 - y / 150 },
      { shape: ring(MOON, R) },
      { shape: [...SWELL.map(([x, y]) => [x, y - 42]).reverse(), ...SWELL], rim: 1, guides: [SWELL], tone: (x) => 1.6 + 4.2 * lit(x, 0, 390, 0, 130, 1) },
      { shape: TAIL, guides: [TAIL], tone: () => 6.2 },
      { shape: BODY, guides: [BODY, HAUNCH, LEG], tone: (x, y) => 6.2 - 2.4 * lit(x, y, 494, 230, 12, 60) },
      { shape: HAUNCH, rim: 1.8, guides: [spiral([368, 268], 53)], tone: (x, y) => 6.2 - 2.6 * lit(x, y, 350, 246, 26, 20) },
      { shape: FOOT, rim: 1.8, guides: [FOOT], tone: () => 6 },
      { shape: HEAD },
    ]),
    ...face,
    ...face.map(({ at, half, bend, w }) => ({ at: mirror([at])[0], half: [-half[0], half[1]], bend: [-bend[0], bend[1]], w })),
  ];

  // Each stroke starts somewhere on the sheet, paired off so that few of them cross the whole of it.
  const r = random(7);
  const ranked = (list) => [...list].sort((a, b) => a.at[1] - b.at[1]).flatMap((_, k, all) => (k % 48 ? [] : all.slice(k, k + 48).sort((a, b) => a.at[0] - b.at[0])));
  const starts = ranked(picture.map((_, k) => ({ at: [28 + 575 * ((0.7549 * k) % 1) + 9 * r(), 28 + 335 * ((0.5698 * k) % 1) + 9 * r()] })));
  ranked(picture).forEach((stroke, k) => {
    const [u, v] = stroke.half;
    Object.assign(stroke, { from: starts[k].at, size: Math.hypot(u, v), turn: Math.atan2(v, u), off: Math.PI * (r() - 0.5), wait: r() });
  });
  return { patch, picture };
}
let made;

export default {
  id: 'same-hand',
  seconds: 17,
  still: 15.2,
  beats: [
    { at: 0, say: 'First, a square cut from another picture by the same artist.' },
    { at: 4.2, say: 'Then noise: over eleven hundred short strokes, at every angle.' },
    { at: 8.4, say: 'They settle, and each one turns to run as the lines in the square do.' },
    { at: 13, say: 'A new picture, and plainly the same hand.' },
  ],

  // The same strokes every time, so they are worked out once.
  setup: () => (made ??= make()),

  draw(s, t, { patch, picture }) {
    const front = lerp(-60, 460, clamp((t - 8) / 4.7)); // how far down the sheet the noise has settled
    const tone = s.mix('paper', 'muted', 0.67);

    /** Strokes of one width go down together. On a postcard the broad ones are held back, or they would close up. */
    const lay = (strokes, stroke = 'ink', alpha = 1) => {
      const widths = new Map();
      for (const k of strokes) {
        const w = Math.round(2 * (s.quiet ? Math.min(k.w, 3.4) : k.w)) / 2;
        if (!widths.has(w)) widths.set(w, []);
        widths.get(w).push(k);
      }
      for (const [w, all] of widths) {
        s.shape((pen) => {
          for (const { at: [x, y], half: [u, v], bend: [c, d] } of all) {
            pen.moveTo(x - u - c, y - v - d);
            pen.quadraticCurveTo(x + c, y + d, x + u - c, y + v - d);
          }
        }, { stroke, w, alpha: w && alpha });
      }
    };
    const tones = () => {
      s.wash(box(24, 24, 592, 304), [[0, 24], s.mix('paper', tone, front / 60)], [[0, clamp(front, 30, 328)], 'paper']);
      s.fill(ring(MOON, R), 'paper');
      for (const shape of [TAIL, BODY, HEAD]) s.wash(shape, [[0, front - 80], tone], [[0, front + 20], 'paper']);
      for (const shape of [...EYES, MUZZLE]) s.fill(shape, 'paper');
    };
    const mount = (at, scale, rim, body) => s.group({ at, scale }, () => {
      s.fill(box(-rim, -rim, SIDE + 2 * rim, SIDE + 2 * rim), 'paper');
      s.group({ clip: PATCH }, body);
    });
    const pencil = (alpha) => {
      lay(patch.map((k) => ({ ...k, w: 1 })), 'faint', alpha);
      s.line(PATCH, { close: true, stroke: 'faint', alpha });
    };

    // The picture. What lies under a square is left out.
    const lift = move(t, 13.4, 1.3);
    if (t > 4) {
      if (t > 8) tones();
      lay(picture.map(({ at, half, bend, w, from, size, turn, off, wait }) => {
        const k = ease(clamp((front - at[1] + 70 - 40 * wait) / 120));
        const a = turn + off * (1 - k);
        const long = lerp(7, size, k);
        const loose = 6 * (1 - k);
        return {
          at: [lerp(from[0], at[0], k) + loose * Math.cos(9 * wait + 0.9 * t), lerp(from[1], at[1], k) + loose * Math.sin(15 * wait + 0.7 * t)],
          half: k < 1 ? [long * Math.cos(a), long * Math.sin(a)] : half,
          bend: bend.map((v) => v * k),
          w: lerp(2.5, w, k) * ease(clamp((t - 4.2 - wait) / 0.5)),
        };
      }).filter(({ at: [x, y] }) => x > 188 || ((y > 188 || t < 5) && (y < 212 || lift < 1))));

      const alpha = ease(clamp((front - 90) / 110));
      s.lines([...WHISKERS, ...WHISKERS.map(mirror)], { w: 1.3, alpha });
      for (const x of [436, 488]) {
        s.shape((pen) => pen.ellipse(x, 118, 7, 10.8, 0, 0, 2 * Math.PI), { fill: 'ink', alpha });
        s.dot([x + 2.5, 113.5], 2.2, 'paper', { alpha });
      }
      s.fill(NOSE, 'ink', { alpha });
      s.line([[452, 150], [459, 150], [462, 143], [465, 150], [472, 150]], { w: 1.6, alpha });
    }

    // The match: a square of the finished picture, lifted off and laid under the patch.
    s.group({ at: CUTOUT }, () => s.line(PATCH, { p: move(t, 12.7, 0.8), close: true, stroke: 'paper', w: 2.4 }));
    if (lift) {
      const rim = 6 * clamp(9 * lift);
      mount(between(CUTOUT, BELOW, lift), 1, rim, () => {
        s.group({ at: CUTOUT.map((v) => -v) }, () => {
          tones();
          lay(picture.filter(({ at: [x, y] }) => Math.abs(x - 368) < 92 && Math.abs(y - 268) < 92));
        });
        s.line(PATCH, { close: true, w: rim });
      });
    }

    // The patch, cut large, then set in the corner.
    const go = move(t, 3.9, 1);
    const alpha = move(t, 0.5, 2);
    mount(between(LARGE, CORNER, go), 2 - go, 6, () => {
      s.wash(PATCH, [[0, 0], tone], [[0, 120], 'paper'], { alpha });
      s.fill(WAVE, tone, { alpha });
      if (alpha < 1) pencil(1);
      lay(patch.slice(0, move(t, 0.3, 3) * patch.length));
      s.line(PATCH, { p: move(t, 0.2, 1.6), close: true, stroke: 'seal', w: 6 });
    });

    s.fill(box(0, 0, W, H), 'paper', { alpha: move(t, 16, 0.6) });
    if (t > 16.5) s.group({ at: LARGE, scale: 2, clip: PATCH }, () => pencil(move(t, 16.5, 0.5)));
  },
};
