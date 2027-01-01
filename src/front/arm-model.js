/**
 * The two arms: seven turning joints each, and a hand with two fingers. Every piece is modelled along y from its own
 * joint, with the joint's axis along z, so that `arm.js` only has to place them. One unit is about 100 pixels.
 */
import { M, V, box, turned, rod, pillow, round, cable } from './ink.js';

const Q = Math.PI / 2;
const Z = M.turnX(Q); // a turned part's axis, from y to z
const X = M.turnZ(-Q); // and from y to x

/** Lengths: shoulder above the table, shoulder to elbow, elbow to wrist, wrist to grip, and how wide the hand opens. */
export const LONG = { shoulder: 1.9, upper: 3.66, fore: 3.46, hand: 1.66, open: 1.02 };
export const SHORT = { shoulder: 1.9, upper: 2.86, fore: 2.62, hand: 1.66, open: 1.02 };

const [WHITE, GREY, INK, , PALE, , BLUE] = [0, 1, 2, 3, 4, 5, 6];

// (Small parts have no underside: nobody sees it.)
const hex = (r, h) => turned([[r, 0], [r, h * 0.75], [r * 0.84, h], [0, h]], 6);
const disc = (r, h, b = 0.012, n = 48) => turned([[r, 0], [r, h - b], [r - b, h], [0, h]], n);
const arc = (x, y, r, from, to, k = 22) => [...Array(k + 1).keys()].map((j) => [x + r * Math.cos(from + ((to - from) * j) / k), y + r * Math.sin(from + ((to - from) * j) / k)]);
const around = (n, R, make, start = 0) => [...Array(n).keys()].flatMap((j) => make(start + (j / n) * 2 * Math.PI, R));

/** The round face of a joint: flange, bolts, a dark hub with its centre mark. `z` is where it starts, `s` the side. */
function face(y, r, z, s, bolts = 8) {
  const out = (h) => M.chain(M.move(0, y, s * (z + h)), M.turnX(s * Q));
  return [
    { g: disc(r, r * 0.2, 0.014, 56), m: out(0) },
    { g: disc(r * 0.84, r * 0.1, 0.01, 56), m: out(r * 0.2) },
    ...around(bolts, r * 0.64, (a, R) => [{ g: hex(r * 0.088, 0.035), m: M.chain(M.move(R * Math.cos(a), y + R * Math.sin(a), 0), M.chain(M.move(0, 0, s * (z + r * 0.3)), M.turnX(s * Q))) }], Q / 2),
    { g: disc(r * 0.4, r * 0.13, 0.01, 40), m: out(r * 0.3), tone: INK },
    { g: disc(r * 0.13, r * 0.05, 0.006, 20), m: out(r * 0.43) },
  ];
}

/** The same parts on a shorter tube: what is between `from` and `to` along the link gives way by `less`. */
function shorten(parts, from, to, less) {
  if (!less) return parts;
  const k = (to - from - less) / (to - from);
  return parts.map(({ g, m = M.one(), ...rest }) => {
    const [p, n] = [[], []];
    for (let j = 0; j < g.p.length; j += 3) {
      const [x, y, z] = M.at(m, g.p.slice(j, j + 3));
      p.push(x, y < from ? y : y < to ? from + (y - from) * k : y - less, z);
      n.push(...M.dir(m, g.n.slice(j, j + 3)));
    }
    return { g: { p, n, i: g.i, along: g.along && M.dir(m, g.along) }, ...rest };
  });
}

export function modelArm(ink, size) {
  const { shoulder: S, hand: L } = size;
  const { upper: A, fore: B } = LONG;

  const base = ink.solid([
    { g: turned([[0, 0], [0.95, 0], [0.95, 0.085], [0.92, 0.115], [0, 0.115]], 80) },
    ...around(12, 0.835, (a, R) => [
      { g: disc(0.075, 0.02, 0.004, 18), m: M.move(R * Math.cos(a), 0.115, R * Math.sin(a)) },
      { g: hex(0.05, 0.06), m: M.move(R * Math.cos(a), 0.135, R * Math.sin(a)), tone: INK },
    ], Math.PI / 12),
    { g: turned([[0, 0.115], [0.72, 0.115], [0.72, 0.19], [0.68, 0.22], [0, 0.22]], 72) },
    { g: turned([[0, 0.22], [0.64, 0.22], [0.58, 0.27], [0.55, 0.34], [0.54, 0.42], [0.54, 0.84], [0, 0.84]], 64) },
    ...around(20, 0.542, (a, R) => [{ g: box(0.035, 0.3, 0.05, 0.012, 1), m: M.chain(M.turnY(a), M.move(0, 0.6, R)) }]).filter((_, j) => j > 1 && j < 19),
    { g: turned([[0, 0.84], [0.515, 0.84], [0.515, 0.9], [0, 0.9]], 56), tone: INK },
    // The connector panel, with the supply and the bus going in.
    { g: box(0.48, 0.34, 0.14, 0.03), m: M.move(0, 0.58, 0.56), tone: GREY },
    ...[-0.12, 0.12].flatMap((x) => [
      { g: disc(0.088, 0.05, 0.01, 26), m: M.chain(M.move(x, 0.58, 0.63), Z) },
      { g: disc(0.058, 0.16, 0.014, 22), m: M.chain(M.move(x, 0.58, 0.66), Z), tone: INK },
    ]),
    { g: cable([[-0.12, 0.58, 0.78], [-0.13, 0.55, 0.96], [-0.2, 0.34, 1.2], [-0.42, 0.1, 1.3], [-0.9, 0.035, 1.3], [-1.6, 0.035, 1.16], [-2.6, 0.035, 1.02], [-4.5, 0.035, 1.0]], 0.034, 10), tone: INK },
    { g: cable([[0.12, 0.58, 0.78], [0.11, 0.56, 1.02], [0.0, 0.32, 1.3], [-0.3, 0.06, 1.38], [-0.9, 0.03, 1.4], [-1.7, 0.03, 1.28], [-2.7, 0.03, 1.16], [-4.5, 0.03, 1.12]], 0.026, 10), tone: BLUE },
  ]);

  const cheek = [[-0.53, 1.08], [0.53, 1.08], [0.53, 1.22], ...arc(0, S, 0.46, -0.24, Math.PI + 0.24, 26), [-0.53, 1.22]];
  const turret = ink.solid([
    { g: turned([[0, 0.9], [0.57, 0.9], [0.6, 0.93], [0.6, 1.03], [0.57, 1.06], [0, 1.06]], 64) },
    ...around(18, 0.602, (a, R) => [{ g: disc(0.024, 0.02, 0.004, 10), m: M.chain(M.turnY(a), M.move(0, 0.99, R), Z), tone: INK }]),
    ...[-0.4, 0.4].map((z) => ({ g: pillow(cheek, 0.14, 0.025), m: M.move(0, 0, z) })),
    { g: box(0.84, 0.28, 0.66, 0.04), m: M.move(0, 1.21, 0), tone: GREY },
    { g: box(0.4, 0.08, 0.02, 0.01), m: M.move(0, 1.24, 0.475), tone: PALE },
    ...[-0.43, 0.43].map((x) => ({ g: hex(0.036, 0.03), m: M.chain(M.move(x, 1.17, 0.47), Z), tone: INK })),
    ...face(S, 0.42, 0.47, 1, 10),
    ...face(S, 0.42, 0.47, -1, 10),
  ]);

  // Upper arm: the half that only pitches, then, past the roll joint, the half that also rolls.
  const upperA = ink.solid([
    { g: rod(0.36, 0.62, 0.02, 48), m: Z, tone: GREY },
    { g: turned([[0, 0.2], [0.235, 0.2], [0.235, 0.56], [0.25, 0.58], [0.32, 0.58], [0.335, 0.595], [0.335, 0.7], [0.32, 0.715], [0, 0.715]], 48) },
    { g: turned([[0, 0.715], [0.3, 0.715], [0.3, 0.765], [0, 0.765]], 40), tone: INK },
  ]);
  const fork = (at, r, w, foot) => [[-w, foot], [w, foot], [w, foot + 0.12], ...arc(0, at, r, -0.32, Math.PI + 0.32, 28), [-w, foot + 0.12]];
  const upperB = ink.solid(shorten([
    { g: turned([[0, 0.765], [0.32, 0.765], [0.335, 0.78], [0.335, 0.93], [0.32, 0.945], [0.235, 0.945], [0.215, 0.965], [0.215, 1.1], [0, 1.1]], 48) },
    ...around(10, 0.336, (a, R) => [{ g: disc(0.022, 0.016, 0.003, 10), m: M.chain(M.turnY(a), M.move(0, 0.855, R), Z), tone: INK }]),
    { g: rod(0.18, 1.8, 0.01, 40), m: M.move(0, 1.86, 0) },
    // Clamps that hold the tube, each with its screw.
    ...[1.2, 2.6].flatMap((y) => [
      { g: rod(0.215, 0.13, 0.012, 40), m: M.move(0, y, 0), tone: GREY },
      { g: box(0.13, 0.13, 0.12, 0.015), m: M.move(0, y, 0.225), tone: GREY },
      { g: disc(0.033, 0.03, 0.006, 14), m: M.chain(M.move(0, y, 0.285), Z), tone: INK },
    ]),
    // The gas spring beside it.
    { g: rod(0.056, 0.86, 0.01, 20), m: M.move(0.27, 1.72, 0) },
    { g: rod(0.027, 0.52, 0.006, 14), m: M.move(0.27, 2.36, 0), tone: GREY },
    ...[1.2, 2.6].map((y) => ({ g: box(0.22, 0.07, 0.1, 0.015), m: M.move(0.21, y, 0) })),
    ...[1.2, 2.6].map((y) => ({ g: rod(0.05, 0.13, 0.008, 18), m: M.chain(M.move(0.27, y, 0), Z), tone: INK })),
    // Cables down the other side, and round into the elbow's hollow shaft.
    { g: cable([[-0.1, 0.86, 0.3], [-0.16, 0.92, 0.36], [-0.25, 1.15, 0.2], [-0.24, 1.5, 0.05], [-0.24, 1.9, 0.04], [-0.24, 2.4, 0.06], [-0.3, 2.85, 0.16], [-0.46, 3.18, 0.42], [-0.4, 3.5, 0.6], [-0.13, A, 0.64], [0, A, 0.58]], 0.034, 10), tone: INK },
    { g: cable([[-0.2, 0.86, 0.24], [-0.27, 0.93, 0.28], [-0.315, 1.15, 0.12], [-0.31, 1.5, 0.0], [-0.31, 1.9, -0.02], [-0.31, 2.4, 0.0], [-0.36, 2.85, -0.05], [-0.3, 3.15, -0.3], [-0.1, 3.3, -0.34]], 0.027, 10), tone: BLUE },
    ...[1.55, 2.2].map((y) => ({ g: box(0.17, 0.05, 0.12, 0.02, 2), m: M.move(-0.25, y, 0.03), tone: GREY })),
    // The fork that carries the elbow.
    { g: turned([[0, 2.72], [0.2, 2.72], [0.215, 2.735], [0.215, 2.82], [0.27, 2.82], [0.27, 2.96], [0, 2.96]], 40) },
    { g: box(0.52, 0.16, 0.66, 0.03), m: M.move(0, 3.0, 0), tone: GREY },
    ...[-0.31, 0.31].map((z) => ({ g: pillow(fork(A, 0.37, 0.26, 2.92), 0.1, 0.02), m: M.move(0, 0, z) })),
    ...[-0.175, 0.175].map((x) => ({ g: hex(0.03, 0.025), m: M.chain(M.move(x, 3.0, 0.36), Z), tone: INK })),
    ...face(A, 0.325, 0.36, 1, 8),
    ...face(A, 0.325, 0.36, -1, 8),
  ], 1.3, 2.5, A - size.upper));

  const foreA = ink.solid([
    { g: rod(0.29, 0.5, 0.02, 40), m: Z, tone: GREY },
    { g: turned([[0, 0.16], [0.185, 0.16], [0.185, 0.5], [0.25, 0.5], [0.262, 0.512], [0.262, 0.61], [0.25, 0.622], [0, 0.622]], 40) },
    { g: turned([[0, 0.622], [0.232, 0.622], [0.232, 0.665], [0, 0.665]], 36), tone: INK },
  ]);
  const foreB = ink.solid(shorten([
    { g: turned([[0, 0.665], [0.25, 0.665], [0.262, 0.677], [0.262, 0.79], [0.25, 0.802], [0.185, 0.802], [0.172, 0.815], [0.172, 1.0], [0, 1.0]], 40) },
    ...around(8, 0.263, (a, R) => [{ g: disc(0.019, 0.014, 0.003, 10), m: M.chain(M.turnY(a), M.move(0, 0.733, R), Z), tone: INK }]),
    { g: turned([[0, 0.9], [0.15, 0.9], [0.122, 2.68], [0, 2.68]], 40) },
    ...[[0.95, 0.182], [2.5, 0.156]].flatMap(([y, r]) => [
      { g: rod(r, 0.11, 0.01, 36), m: M.move(0, y, 0), tone: GREY },
      { g: box(0.105, 0.11, 0.1, 0.012), m: M.move(0, y, r + 0.005), tone: GREY },
      { g: disc(0.027, 0.026, 0.005, 14), m: M.chain(M.move(0, y, r + 0.055), Z), tone: INK },
    ]),
    // The driver box for the wrist, strapped under the tube.
    { g: box(0.2, 0.52, 0.26, 0.035), m: M.move(0.21, 1.5, 0) },
    { g: box(0.02, 0.34, 0.15, 0.008), m: M.move(0.315, 1.5, 0), tone: PALE },
    ...[1.33, 1.67].map((y) => ({ g: disc(0.022, 0.016, 0.003, 10), m: M.chain(M.move(0.21, y, 0.13), Z), tone: INK })),
    { g: box(0.12, 0.03, 0.02, 0.006), m: M.move(0.21, 1.53, 0.13), tone: INK },
    { g: box(0.12, 0.03, 0.02, 0.006), m: M.move(0.21, 1.47, 0.13), tone: INK },
    { g: cable([[0.21, 1.74, 0.02], [0.22, 1.95, 0.03], [0.185, 2.25, 0.06], [0.2, 2.55, 0.1], [0.29, 2.85, 0.24], [0.34, 3.12, 0.4], [0.22, 3.38, 0.47], [0.08, B, 0.46], [0, B, 0.42]], 0.026, 10), tone: INK },
    { g: cable([[-0.1, 0.73, 0.22], [-0.15, 0.76, 0.27], [-0.2, 0.98, 0.14], [-0.195, 1.35, 0.03], [-0.185, 1.8, 0.02], [-0.175, 2.3, 0.02], [-0.19, 2.6, 0.02], [-0.2, 2.78, -0.04], [-0.12, 2.92, -0.1], [0, 2.95, -0.1]], 0.026, 10), tone: BLUE },
    ...[1.42, 2.06].map((y) => ({ g: box(0.13, 0.045, 0.1, 0.016, 2), m: M.move(-0.17, y, 0.02), tone: GREY })),
    { g: turned([[0, 2.64], [0.145, 2.64], [0.155, 2.65], [0.155, 2.72], [0.195, 2.72], [0.195, 2.84], [0, 2.84]], 36) },
    { g: box(0.38, 0.11, 0.5, 0.025), m: M.move(0, 2.88, 0), tone: GREY },
    ...[-0.22, 0.22].map((z) => ({ g: pillow(fork(B, 0.265, 0.19, 2.84), 0.08, 0.016), m: M.move(0, 0, z) })),
    ...face(B, 0.235, 0.26, 1, 6),
    ...face(B, 0.235, 0.26, -1, 6),
  ], 1.05, 2.4, B - size.fore));

  const wrist = ink.solid([
    { g: rod(0.225, 0.35, 0.015, 40), m: Z, tone: GREY },
    { g: turned([[0, 0.1], [0.145, 0.1], [0.145, 0.32], [0.215, 0.32], [0.225, 0.33], [0.225, 0.45], [0, 0.45]], 36) },
    { g: turned([[0, 0.45], [0.2, 0.45], [0.2, 0.485], [0, 0.485]], 36), tone: INK },
  ]);

  // The hand: force sensor, a body with its rail, a camera that looks along the fingers.
  const palm = ink.solid([
    { g: turned([[0, 0.485], [0.25, 0.485], [0.265, 0.5], [0.265, 0.6], [0.25, 0.615], [0, 0.615]], 44), tone: GREY },
    ...around(8, 0.266, (a, R) => [{ g: disc(0.018, 0.012, 0.003, 10), m: M.chain(M.turnY(a), M.move(0, 0.55, R), Z), tone: INK }]),
    { g: pillow(round(0.62, 0.14, 0.03), 0.4, 0.02), m: M.move(0, 0.675, 0) },
    { g: pillow(round(1.34, 0.25, 0.05), 0.4, 0.03), m: M.move(0, 0.86, 0) },
    { g: box(1.18, 0.06, 0.03, 0.01), m: M.move(0, 0.9, 0.195), tone: INK },
    { g: box(1.18, 0.06, 0.03, 0.01), m: M.move(0, 0.9, -0.195), tone: INK },
    ...[-1, 1].flatMap((s) => [-0.58, 0.58].map((x) => ({ g: disc(0.026, 0.02, 0.004, 12), m: M.chain(M.move(x, 0.8, s * 0.195), M.turnX(s * Q)), tone: INK }))),
    { g: box(1.2, 0.05, 0.16, 0.01), m: M.move(0, 1.0, 0), tone: BLUE },
    { g: box(0.1, 0.16, 0.1, 0.02), m: M.move(0, 0.79, 0.24), tone: GREY },
    { g: pillow(round(0.36, 0.17, 0.05), 0.13, 0.025), m: M.move(0, 0.84, 0.33) },
    ...[-0.095, 0.095].flatMap((x) => [
      { g: disc(0.055, 0.04, 0.008, 22), m: M.move(x, 0.915, 0.33), tone: INK },
      { g: disc(0.045, 0.02, 0.006, 22), m: M.chain(M.move(x, 0.84, 0.395), Z), tone: INK },
    ]),
  ]);
  // A block on the rail, a web, and a straight blade.
  const web = [[-0.03, 0], [0.095, 0], [0.095, 0.1], [0.045, 0.27], [-0.03, 0.27]];
  // One finger, its inner side towards -x; the other is its mirror image.
  const finger = ink.solid([
    { g: box(0.2, 0.12, 0.32, 0.02), m: M.move(0.06, 1.06, 0), tone: GREY },
    ...[-1, 1].map((s) => ({ g: disc(0.026, 0.02, 0.004, 12), m: M.chain(M.move(0.06, 1.06, s * 0.16), M.turnX(s * Q)), tone: INK })),
    { g: pillow(web, 0.26, 0.012, 2), m: M.move(0.06, 1.1, 0) },
    { g: box(0.072, 0.56, 0.2, 0.014, 2), m: M.move(0.062, 1.6, 0) },
    { g: box(0.05, 0.07, 0.14, 0.014, 2), m: M.move(0.05, 1.895, 0), tone: GREY },
        // The pad turns on a pin, so that a thing can swing upright between the fingers.
    { g: disc(0.125, 0.035, 0.01, 30), m: M.chain(M.move(0.025, L, 0), M.turnZ(Q)), tone: INK },
    { g: disc(0.05, 0.03, 0.006, 20), m: M.chain(M.move(0.1, L, 0), X), tone: GREY },
  ]);

  return { base, turret, upperA, upperB, foreA, foreB, wrist, palm, finger };
}
