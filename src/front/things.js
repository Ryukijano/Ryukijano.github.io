/**
 * The seven things on the table. Each stands on y = 0, looks towards the reader (+z) and is about one unit across.
 * `w`, `h`, `d` are its outer sizes, which are also the box the physics uses. `grip` is where a hand takes it:
 * `at` in its own axes, `gap` between the fingers, and `turn`, 0 for left and right, 1 for front and back.
 * `foot` is where the other hand takes it from below: how far out, how high above its foot, the gap, and how far forward.
 * `face`, where there is one, is the part its page opens out of: left, foot, right, top, and how far it stands out.
 */
import { M, V, box, turned, rod, ball, plate, pillow, round, curve, cable } from './ink.js';

const Q = Math.PI / 2;
const Z = M.turnX(Q);
const X = M.turnZ(-Q);
const [WHITE, GREY, INK, , PALE, BUFF, BLUE, SEAL] = [0, 1, 2, 3, 4, 5, 6, 7];
const disc = (r, h, b = 0.01, n = 32) => turned([[r, 0], [r, h - b], [r - b, h], [0, h]], n);
const at = (x, y, z, ...m) => M.chain(M.move(x, y, z), ...m);
const twice = (x, make) => [-x, x].flatMap(make);

function computer() {
  const screen = round(0.62, 0.46, 0.05);
  return {
    w: 1.08, h: 1.06, d: 0.86,
    face: [-0.31, 0.518, 0.31, 0.978, 0.34],
    grip: { at: [0, 0.78, 0.18], gap: 0.88, turn: 0 },
    foot: [0.34, 0.12, 0.86, 0],
    still: [
      // The case, flat, with its drives.
      { g: box(1.08, 0.25, 0.82, 0.022), m: at(0, 0.15, 0), tone: BUFF },
      ...twice(0.42, (x) => twice(0.3, (z) => [{ g: disc(0.05, 0.03), m: at(x, 0, z), tone: INK }])),
      { g: box(1.0, 0.18, 0.03, 0.012), m: at(0, 0.155, 0.41) },
      { g: box(0.4, 0.07, 0.02, 0.008), m: at(0.27, 0.196, 0.428), tone: BUFF },
      { g: box(0.34, 0.012, 0.012, 0.003, 1), m: at(0.27, 0.205, 0.438), tone: INK },
      { g: box(0.045, 0.02, 0.012, 0.004, 1), m: at(0.435, 0.177, 0.438), tone: INK },
      { g: box(0.27, 0.06, 0.02, 0.008), m: at(0.335, 0.112, 0.428), tone: BUFF },
      { g: box(0.19, 0.014, 0.012, 0.003, 1), m: at(0.325, 0.12, 0.438), tone: INK },
      { g: box(0.035, 0.022, 0.014, 0.004, 1), m: at(0.445, 0.104, 0.438), tone: GREY },
      ...[...Array(7).keys()].map((j) => ({ g: box(0.014, 0.11, 0.012, 0.003, 1), m: at(-0.44 + j * 0.042, 0.155, 0.425), tone: INK })),
      { g: disc(0.036, 0.02, 0.006, 24), m: at(-0.07, 0.178, 0.424, Z), tone: GREY },
      { g: disc(0.013, 0.014, 0.003, 12), m: at(-0.07, 0.108, 0.424, Z), tone: INK },
      // The foot the screen turns on.
      { g: turned([[0, 0.27], [0.32, 0.27], [0.3, 0.3], [0.22, 0.33], [0.2, 0.36], [0, 0.36]], 40), tone: BUFF },
      // The tube's box, stepped towards the back, and the front frame.
      { g: box(0.52, 0.46, 0.3, 0.05), m: at(0, 0.7, -0.27), tone: BUFF },
      { g: box(0.74, 0.62, 0.3, 0.05), m: at(0, 0.705, -0.02), tone: BUFF },
      { g: pillow(round(0.88, 0.71, 0.05), 0.2, 0.03), m: at(0, 0.705, 0.22), tone: BUFF },
      { g: pillow(round(0.72, 0.53, 0.05), 0.02, 0.008), m: at(0, 0.745, 0.322) },
      { g: pillow(screen, 0.03, 0.014), m: at(0, 0.748, 0.33), tone: PALE },
      { g: box(0.16, 0.028, 0.012, 0.005, 1), m: at(-0.27, 0.418, 0.322), tone: GREY },
      ...[0.2, 0.27, 0.34].map((x) => ({ g: disc(0.018, 0.018, 0.004, 14), m: at(x, 0.418, 0.318, Z), tone: INK })),
      // A prompt.
      { g: box(0.085, 0.022, 0.008, 0.003, 1), m: at(-0.19, 0.85, 0.348, M.turnZ(-0.6)), tone: INK },
      { g: box(0.085, 0.022, 0.008, 0.003, 1), m: at(-0.19, 0.807, 0.348, M.turnZ(0.6)), tone: INK },
    ],
    pinch: 0.72,
    accent: [{ g: box(0.085, 0.13, 0.012, 0.004, 1), m: at(-0.065, 0.828, 0.35), tone: INK }],
  };
}

function card() {
  const N = 11;
  const blade = pillow([[0.055, -0.03], [0.12, -0.055], [0.19, -0.06], [0.232, -0.035], [0.225, 0.03], [0.17, 0.022], [0.1, 0.028], [0.055, 0.03]], 0.014, 0.005, 2);
  const fan = ([x, y]) => [
    { g: disc(0.262, 0.012, 0.003, 48), m: at(x, y, 0.158, Z), tone: INK },
    { g: turned([[0.256, 0], [0.256, 0.026], [0.262, 0.032], [0.28, 0.032], [0.286, 0.026], [0.286, 0]], 56), m: at(x, y, 0.158, Z) },
  ];
  const eye = [-0.22, 0.5];
  return {
    w: 1.26, h: 0.94, d: 0.36,
    grip: { at: [0, 0.68, 0.03], gap: 0.27, turn: 1 },
    foot: [0.42, 0.04, 0.4, -0.02],
    still: [
      // The slot it stands in.
      { g: box(1.06, 0.075, 0.18, 0.014), m: at(0.04, 0.085, -0.04), tone: GREY },
      { g: box(0.98, 0.012, 0.012, 0.003, 1), m: at(0.04, 0.096, 0.052), tone: INK },
      ...[-0.42, 0.5].map((x) => ({ g: box(0.1, 0.06, 0.36, 0.014), m: at(x, 0.03, -0.02), tone: GREY })),
      { g: box(0.05, 0.16, 0.1, 0.014), m: at(0.56, 0.14, -0.04), tone: GREY },
      { g: box(0.9, 0.09, 0.016, 0.004), m: at(0.02, 0.155, -0.04), tone: BUFF },
      ...[...Array(13).keys()].map((j) => ({ g: box(0.012, 0.075, 0.008, 0.002, 1), m: at(-0.38 + j * 0.067, 0.16, -0.028), tone: INK })),
      // The board, and the plate that bolts to the case.
      { g: box(1.16, 0.6, 0.03, 0.008), m: at(0.04, 0.49, -0.04), tone: PALE },
      { g: box(0.026, 0.82, 0.3, 0.008), m: at(-0.56, 0.52, 0.05) },
      { g: box(0.11, 0.026, 0.3, 0.008), m: at(-0.6, 0.93, 0.05) },
      // The cooler.
      { g: pillow([[-0.52, 0.24], [0.16, 0.24], [0.22, 0.3], [0.22, 0.7], [0.16, 0.76], [-0.46, 0.76], [-0.52, 0.7]], 0.19, 0.022), m: at(0, 0, 0.07) },
      ...fan(eye),
      ...[...Array(5).keys()].map((j) => ({ g: box(0.085, 0.012, 0.012, 0.003, 1), m: at(0.125, 0.34 + j * 0.032, 0.166), tone: INK })),
      ...[[-0.475, 0.285], [-0.475, 0.715], [0.165, 0.3], [0.165, 0.7]].map(([x, y]) => ({ g: disc(0.02, 0.014, 0.003, 12), m: at(x, y, 0.163, Z), tone: INK })),
      // Two heat pipes, from the cooler to the fins over the memory.
      ...[0.64, 0.58].map((y, j) => ({ g: cable([[0.18, y, 0.07], [0.3, y, 0.08], [0.36, y - 0.01, 0.08], [0.4, y - 0.05, 0.08], [0.41, 0.44, 0.08 - j * 0.01]], 0.02, 10), tone: BUFF })),
      ...[...Array(6).keys()].map((j) => ({ g: box(0.24, 0.014, 0.1, 0.004, 1), m: at(0.42, 0.35 + j * 0.034, 0.045) })),
      { g: box(0.13, 0.09, 0.04, 0.008), m: at(0.3, 0.25, -0.01), tone: INK },
      { g: box(0.13, 0.09, 0.04, 0.008), m: at(0.47, 0.25, -0.01), tone: INK },
      ...[0.5, 0.56].flatMap((x) => [0.6, 0.67].map((y) => ({ g: disc(0.026, 0.07, 0.006, 16), m: at(x, y, -0.025, Z), tone: GREY }))),
      { g: box(0.2, 0.09, 0.1, 0.01), m: at(0.47, 0.765, 0.01), tone: INK },
    ],
    pinch: 0.3,
    accent: [{ g: turned([[0, 0], [0.066, 0], [0.066, 0.02], [0.05, 0.036], [0, 0.04]], 28), m: at(...eye, 0.17, Z) }],
    moving: { fan: { parts: [...Array(N).keys()].map((j) => ({ g: blade, m: M.chain(M.turnZ((j / N) * 2 * Math.PI), M.turnX(0.5)) })), at: [...eye, 0.188] } },
  };
}

function fridge() {
  const tall = 1.02;
  const plates = [[0.93, 0.32], [0.77, 0.285], [0.62, 0.25], [0.48, 0.215], [0.35, 0.18]];
  const rods = plates.slice(1).flatMap(([y, r], j) => {
    const top = plates[j][0];
    return [0.5, 1.57, 2.64, 3.9, 5.5].map((a) => ({ g: rod(0.011, top - y, 0.002, 8), m: at((r - 0.05) * Math.cos(a), (top + y) / 2, (r - 0.05) * Math.sin(a)), tone: BUFF }));
  });
  // The coaxial lines, each with a loop between two stages so that it can shrink.
  const lines = plates.slice(1).flatMap(([y, r], j) => {
    const top = plates[j][0] - 0.012;
    const gap = top - y - 0.02;
    const z = (r - 0.05) * 0.8;
    return [-1, 1].map((s) => {
      const x = s * r * 0.42;
      const e = s * gap * 0.3;
      return { g: cable([[x, top, z], [x, top - gap * 0.3, z], [x + e, top - gap * 0.5, z + 0.02], [x, top - gap * 0.72, z + 0.02], [x - e, top - gap * 0.5, z + 0.02], [x, top - gap * 0.3, z + 0.01], [x, y + 0.012, z]], 0.005, 6, 5), tone: INK };
    });
  });
  return {
    w: 0.9, h: 1.24, d: 0.66,
    grip: { at: [0, 1.17, 0], gap: 0.3, turn: 0 },
    foot: [0.3, 0.04, 0.68, 0],
    still: [
      { g: box(0.9, 0.06, 0.64, 0.016), m: at(0, 0.03, 0) },
      ...twice(0.4, (x) => [{ g: disc(0.014, 0.014, 0.003, 12), m: at(x, 0.03, 0.315, Z), tone: INK }]),
      ...twice(0.4, (x) => twice(0.27, (z) => [
        { g: rod(0.021, tall - 0.05, 0.004, 14), m: at(x, 0.05 + (tall - 0.05) / 2, z) },
        { g: disc(0.036, 0.03, 0.008, 16), m: at(x, 0.055, z), tone: GREY },
      ])),
      { g: box(0.9, 0.06, 0.64, 0.016), m: at(0, tall + 0.03, 0) },
      ...twice(0.4, (x) => [{ g: disc(0.02, 0.014, 0.003, 12), m: at(x, tall + 0.03, 0.32, Z), tone: INK }]),
      // The cold head on top, and its two hoses' stubs.
      { g: turned([[0, 1.08], [0.24, 1.08], [0.24, 1.105], [0.23, 1.112], [0.135, 1.112], [0.135, 1.2], [0.12, 1.22], [0, 1.22]], 40), tone: GREY },
      { g: disc(0.07, 0.03, 0.008, 20), m: at(0, 1.22, 0), tone: INK },
      ...twice(0.185, (x) => [{ g: disc(0.02, 0.03, 0.004, 6), m: at(x, 1.11, 0.02), tone: INK }]),
      { g: rod(0.05, 0.12, 0.004, 20), m: at(0, 0.98, 0), tone: GREY },
      ...plates.map(([y, r]) => ({ g: turned([[0, -0.014], [r - 0.004, -0.014], [r, -0.01], [r, 0.01], [r - 0.004, 0.014], [0, 0.014]], 52), m: at(0, y, 0), tone: BUFF })),
      ...rods,
      ...lines,
      // The mixing chamber and the cold finger.
      { g: turned([[0, 0.25], [0.08, 0.25], [0.095, 0.262], [0.095, 0.325], [0, 0.34]], 32), m: at(0, 0, 0.02), tone: BUFF },
    ],
    pinch: 0.66,
    accent: [{ g: turned([[0, 0.1], [0.055, 0.1], [0.062, 0.108], [0.062, 0.235], [0.055, 0.25], [0, 0.25]], 28), m: at(0, 0, 0.02), tone: BUFF }],
  };
}

function book() {
  // Written in the book's own axes: x across, y up the page, z out of it. Then leant back on its rest.
  const LEAN = -0.36;
  const lean = at(0, 0.1, 0.17, M.turnX(LEAN));
  const [WIDE, TALL, H] = [0.6, 0.78, 0.385];
  // Each half is a block of pages that swells out of the spine and falls to its edge; the left one is thinner.
  const thick = (s) => (x) => { const k = x / WIDE; return (s < 0 ? 0.74 : 1) * (0.03 + 0.135 * Math.sin(Math.min(1, k / 0.3) * Q) * (1 - 0.62 * Math.max(0, (k - 0.3) / 0.7) ** 1.5)); };
  const steps = [...Array(19).keys()].map((j) => (j / 18) * WIDE);
  const sheet = (s, from, to) => plate([...steps.map((x) => [x, thick(s)(x) * from]), ...steps.slice().reverse().map((x) => [x, thick(s)(x) * to])], TALL - 0.05 + 0.012 * to, 0.6);
  const on = (m) => M.chain(lean, m);
  const side = (s) => M.chain(M.scale(s, 1, 1), M.turnY(-0.1));
  const over = (s, x, y) => [x, y, thick(s)(x) + 0.003];
  const row = (s, y, from, to, r = 0.0042, tone = INK) => ({ g: cable([...Array(9).keys()].map((j) => over(s, from + ((to - from) * j) / 8, y)), r, 5, 2), m: on(side(s)), tone });
  const line = (s, points, r, tone = INK) => ({ g: cable(points.map(([x, y]) => over(s, x, y)), r, 6, 4), m: on(side(s)), tone });
  return {
    w: 1.24, h: 0.88, d: 0.56,
    face: [-0.6, 0.12, 0.6, 0.84, 0.16],
    grip: { at: [0, 0.64, 0.03], gap: 0.34, turn: 1 },
    foot: [0.25, 0.05, 0.56, 0.06],
    still: [
      // A rest of bent sheet, with a lip that the book stands on.
      { g: box(0.74, 0.03, 0.46, 0.012), m: at(0, 0.02, 0.03) },
      { g: box(0.74, 0.03, 0.2, 0.012), m: at(0, 0.082, 0.235, M.turnX(LEAN)) },
      { g: box(0.74, 0.085, 0.025, 0.01), m: at(0, 0.058, 0.318), tone: GREY },
      { g: box(0.5, 0.62, 0.03, 0.012), m: at(0, 0.34, 0.0, M.turnX(LEAN)), tone: GREY },
      // Boards, spine, and the pages in three gatherings.
      { g: box(0.1, TALL + 0.04, 0.03, 0.012), m: on(at(0, H, -0.02)), tone: INK },
      ...[-1, 1].flatMap((s) => [
        { g: box(WIDE + 0.03, TALL + 0.04, 0.024, 0.008), m: on(M.chain(side(s), at((WIDE + 0.03) / 2, H, -0.013))), tone: INK },
        ...[[0, 0.34], [0.34, 0.68], [0.68, 1]].map(([p, q]) => ({ g: sheet(s, p, q), m: on(M.chain(side(s), at(0, H, 0, M.turnX(Q)))), along: [0.25, 0, 1] })),
      ]),
      // On the left a heading and two paragraphs.
      row(-1, 0.68, 0.34, 0.5, 0.0075),
      ...[0.6, 0.555, 0.51, 0.465, 0.42, 0.33, 0.285, 0.24, 0.195, 0.15, 0.105].map((y, j) => row(-1, y, j === 4 || j === 10 ? 0.3 : j === 0 || j === 5 ? 0.13 : 0.1, 0.52)),
      // On the right a plot, a caption and a few more.
      line(1, [[0.13, 0.7], [0.13, 0.55], [0.13, 0.4]], 0.0048),
      row(1, 0.4, 0.13, 0.52, 0.0048),
      ...[0.2, 0.28, 0.36, 0.44].map((x) => line(1, [[x, 0.4], [x, 0.412], [x, 0.42]], 0.0036)),
      row(1, 0.35, 0.18, 0.44, 0.0036, BLUE),
      ...[0.285, 0.24, 0.195, 0.15, 0.105].map((y, j) => row(1, y, 0.1, j === 4 ? 0.28 : 0.52)),
    ],
    pinch: 0.34,
    accent: [line(1, [[0.145, 0.68], [0.18, 0.575], [0.22, 0.51], [0.28, 0.465], [0.36, 0.44], [0.5, 0.428]], 0.012, BLUE)],
  };
}

/** Five steel balls on threads. They swing and knock: see `swing` in physics.js. */
export const CRADLE = { balls: 5, r: 0.088, high: 0.9, long: 0.6 };
function cradle() {
  const { r, high, long } = CRADLE;
  const rail = (z) => ({ g: cable([[-0.48, 0.06, z], [-0.48, 0.3, z], [-0.48, 0.6, z], [-0.478, 0.82, z], [-0.45, 0.89, z], [-0.38, high + 0.012, z], [-0.2, high + 0.012, z], [0, high + 0.012, z], [0.2, high + 0.012, z], [0.38, high + 0.012, z], [0.45, 0.89, z], [0.478, 0.82, z], [0.48, 0.6, z], [0.48, 0.3, z], [0.48, 0.06, z]], 0.02, 12, 5) });
  const thread = (z) => {
    const to = [0, -long + r + 0.03, 0];
    const d = V.sub(to, [0, 0, z]);
    return { g: rod(0.005, V.len(d), 0.001, 5), m: M.frame(V.mix([0, 0, z], to, 0.5), d), tone: BLUE };
  };
  const one = [
    { g: disc(0.02, 0.035, 0.006, 12), m: at(0, -long + r - 0.006, 0), tone: INK },
    thread(0.2), thread(-0.2),
  ];
  return {
    w: 1.08, h: 0.94, d: 0.56,
    grip: { at: [0, 0.91, 0], gap: 0.46, turn: 1 },
    foot: [0.36, 0.06, 0.6, 0],
    still: [
      { g: box(1.08, 0.085, 0.56, 0.02), m: at(0, 0.06, 0) },
      { g: box(0.84, 0.006, 0.3, 0.003, 1), m: at(0, 0.103, 0), tone: INK },
      ...twice(0.44, (x) => twice(0.2, (z) => [{ g: disc(0.04, 0.02), m: at(x, 0, z), tone: GREY }])),
      rail(0.2), rail(-0.2),
      ...twice(0.48, (x) => twice(0.2, (z) => [{ g: disc(0.034, 0.03, 0.008, 18), m: at(x, 0.09, z), tone: GREY }])),
      ...[...Array(5).keys()].flatMap((j) => [-0.2, 0.2].map((z) => ({ g: rod(0.027, 0.03, 0.004, 14), m: at((j - 2) * 2 * r, high + 0.012, z, X), tone: GREY }))),
    ],
    pinch: 0.5,
    accent: [],
    balls: one,
    bead: [{ g: ball(r, 24), m: at(0, -long, 0) }],
  };
}

function pad() {
  const right = [[0.1, -0.13], [0.2, -0.15], [0.285, -0.215], [0.35, -0.33], [0.415, -0.425], [0.49, -0.455], [0.555, -0.405], [0.582, -0.28], [0.575, -0.1], [0.545, 0.07], [0.48, 0.19], [0.37, 0.242], [0.22, 0.25], [0.1, 0.238]];
  const body = curve([...right, ...right.slice().reverse().map(([x, y]) => [-x, y])], 4);
  const lean = at(0, 0.56, 0.02, M.turnX(-0.3));
  const on = (x, y, z, ...m) => M.chain(lean, at(x, y, z, ...m));
  // A stick: a collar, a neck, and a cap of black rubber with a hollow in it.
  const stick = (x, y) => [
    { g: turned([[0.088, 0], [0.088, 0.008], [0.074, 0.014], [0.07, 0.004], [0, 0.004]], 36), m: on(x, y, 0.098, Z), tone: GREY },
    { g: turned([[0.03, 0], [0.03, 0.05], [0.058, 0.056], [0.062, 0.068], [0.056, 0.078], [0.046, 0.08]], 32), m: on(x, y, 0.102, Z), tone: INK },
    { g: turned([[0.046, 0.08], [0.036, 0.074], [0, 0.072]], 32), m: on(x, y, 0.102, Z), tone: INK },
  ];
  const key = (x, y) => ({ g: turned([[0.034, 0], [0.034, 0.018], [0.026, 0.028], [0, 0.031]], 20), m: on(x, y, 0.1, Z) });
  const arm_ = (a) => ({ g: pillow([[-0.024, 0.02], [0, -0.004], [0.024, 0.02], [0.024, 0.078], [-0.024, 0.078]], 0.022, 0.005, 2), m: on(-0.175, -0.07, 0.11, M.turnZ(a)), tone: INK });
  return {
    w: 1.18, h: 0.84, d: 0.5,
    grip: { at: [0, 0.7, 0.0], gap: 0.3, turn: 1 },
    foot: [0.05, 0.02, 0.5, -0.04],
    still: [
      // It hangs on a thin upright from a round foot.
      { g: turned([[0, 0], [0.24, 0], [0.24, 0.03], [0.225, 0.042], [0.06, 0.05], [0.045, 0.06], [0, 0.06]], 44), m: at(0, 0, -0.04) },
      { g: rod(0.02, 0.46, 0.004, 16), m: at(0, 0.27, -0.05), tone: GREY },
      // Triggers, shoulders, body, and the seam round it.
      ...[-1, 1].flatMap((s) => [
        { g: box(0.2, 0.1, 0.13, 0.04), m: on(s * 0.38, 0.215, -0.07, M.turnZ(s * -0.24)), tone: INK },
        { g: box(0.24, 0.06, 0.09, 0.028), m: on(s * 0.36, 0.238, 0.02, M.turnZ(s * -0.2)), tone: GREY },
      ]),
      { g: pillow(body, 0.2, 0.05, 5), m: lean },
      // The touch plate, the cross, the sticks, the keys, and what lies between.
      { g: pillow(round(0.3, 0.17, 0.03), 0.014, 0.006), m: on(0, 0.135, 0.1), tone: PALE },
      ...[0, 1, 2, 3].map((j) => arm_((j * Math.PI) / 2)),
      ...stick(-0.37, 0.085), ...stick(0.175, -0.07),
      key(0.37, 0.018), key(0.302, 0.086), key(0.37, 0.154),
      ...[-0.2, 0.2].map((x) => ({ g: box(0.02, 0.045, 0.014, 0.006), m: on(x, 0.17, 0.102), tone: INK })),
      ...[...Array(5).keys()].map((j) => ({ g: disc(0.0075, 0.006, 0.002, 8), m: on(-0.05 + j * 0.025, -0.01, 0.099, Z), tone: INK })),
      ...[-1, 1].map((s) => ({ g: disc(0.014, 0.006, 0.002, 12), m: on(s * 0.49, -0.36, 0.085, Z), tone: GREY })),
    ],
    pinch: 0.3,
    accent: [{ ...key(0.438, 0.086) }],
  };
}

function phone() {
  const lean = at(0, 0.09, 0.08, M.turnX(-0.2));
  const on = (x, y, z, ...m) => M.chain(lean, at(x, y, z, ...m));
  const post = (y, h) => ({ g: pillow(round(0.43, h, 0.03, 3), 0.01, 0.004), m: on(0, y, 0.041), tone: PALE });
  const words = (y, w, x = -0.2) => ({ g: box(w, 0.016, 0.008, 0.003, 1), m: on(x + w / 2, y, 0.041), tone: BLUE });
  return {
    w: 0.62, h: 1.08, d: 0.46,
    face: [-0.24, 0.1, 0.24, 1.0, 0.05],
    grip: { at: [0, 0.74, -0.04], gap: 0.54, turn: 0 },
    foot: [0.16, 0.03, 0.46, 0],
    still: [
      { g: pillow(round(0.6, 0.42, 0.1), 0.05, 0.014), m: at(0, 0.025, 0.0, Z) },
      { g: box(0.3, 0.05, 0.12, 0.014), m: at(0, 0.08, 0.1, M.turnX(-0.2)), tone: GREY },
      { g: box(0.22, 0.62, 0.035, 0.014), m: at(0, 0.36, -0.02, M.turnX(-0.2)), tone: GREY },
      { g: pillow(round(0.53, 0.98, 0.075), 0.07, 0.02), m: on(0, 0.49, 0), tone: INK },
      { g: pillow(round(0.485, 0.93, 0.055), 0.012, 0.005), m: on(0, 0.49, 0.033) },
      { g: box(0.014, 0.1, 0.03, 0.004, 1), m: on(0.268, 0.68, 0), tone: GREY },
      { g: box(0.11, 0.026, 0.008, 0.004, 1), m: on(0, 0.915, 0.042), tone: INK },
      // A feed, which goes on past the bottom.
      words(0.86, 0.2), post(0.68, 0.3), words(0.5, 0.36), words(0.46, 0.25), post(0.28, 0.28), words(0.105, 0.33), words(0.065, 0.2),
    ],
    pinch: 0.28,
    accent: [{ g: plate([[-0.045, -0.06], [0.065, 0], [-0.045, 0.06]], 0.02), m: on(0, 0.68, 0.05), tone: INK }],
  };
}

export const THINGS = { home: computer, work: card, research: fridge, writing: book, playground: cradle, about: pad, doomscroll: phone };
