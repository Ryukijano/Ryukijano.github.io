/**
 * The machine, part by part. The chest's middle is the origin of its own frame, y up, z to its front, x to its left.
 * `shells` are what anyone sees. `insides` are what only the lens sees.
 */
import { ball, link, ring } from './ink.js';
import { M, Q, V, X, Z, around, at, box, brick, coil, curve, gear, hose, lid, loft, on, panel, plate, puck, put, ringGear, screw, skin, stick, tube, turned, wire } from './shapes.js';
import { pose } from './policy.js';

export const SHOULDER = [0.257, 0.076, 0];
const PAN = [0, 0.232, -0.005];
const TILT = 0.083; // above the pan stage
const ARMX = 0.11; // where the upright stands that carries the head
const SIDES = [1, -1];
const L = M.turnZ(Q); // lays a part that stands along y along -x
const OVER = M.turnZ(Math.PI); // stands it on its head
const out = (s) => (s > 0 ? X : L);
const row = (n) => [...Array(n).keys()];

const disc = (r, n) => turned([[r, 0], [r, 0.0006], [0, 0.0006]], n);
const FLAT = [0.84, 0.4, 0.54]; // hatching for round faces
/** A motor's end cap along y, standing on y = 0: rim, bolts, a dark middle. */
const cap = (r, h, bolts = 6) => [
  { g: turned([[r, 0], [r, h - 0.003], [r - 0.003, h], [r * 0.62, h], [r * 0.58, h - 0.002], [0, h - 0.002]]), along: FLAT },
  ...put(at(0, h - 0.0005, 0), around(bolts, r * 0.8, screw(r * 0.072), 0.26)),
  { g: disc(r * 0.3), m: at(0, h - 0.002, 0), tone: 2 },
  { g: turned([[r * 0.13, 0], [r * 0.13, 0.003], [0, 0.003]], 6), m: at(0, h - 0.002, 0), fine: true },
];
/** A round plug with its nut, standing on y = 0. */
const gland = (r) => [
  { g: turned([[r * 1.55, 0], [r * 1.55, r * 0.9], [0, r * 0.9]], 6), tone: 0 },
  { g: turned([[r * 1.2, r * 0.9], [r * 1.2, r * 2.2], [r, r * 2.6], [0, r * 2.6]], 14), tone: 4 },
];
/** The outline of a plate with round corners: w by h, r at the corners. */
const rounded = (w, h, r, k = 6) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q) => row(k + 1).map((e) => { const t = (q + e / k) * Q; return [a * (w / 2 - r) + r * Math.cos(t), b * (h / 2 - r) + r * Math.sin(t)]; }));
/** A flat plate with round corners, for glass and covers, d thick along z. */
const pane = (w, h, r, d, k) => plate(rounded(w, h, r, k), d, 0.9);

/* ---- outside ---- */

function bellyParts() {
  const g = loft([
    { y: -0.452, w: 0.222, d: 0.186, r: 0.046 },
    { y: -0.44, w: 0.242, d: 0.206, r: 0.054 },
    { y: -0.225, w: 0.242, d: 0.206, r: 0.054 },
    { y: -0.206, w: 0.228, d: 0.192, r: 0.054 },
    { y: -0.19, w: 0.196, d: 0.168, r: 0.054 },
  ], { m: 8 });
  const parts = [
    ...[0, 8, 16, 24].map((i) => ({ g: skin(g, i, i + 8) })), { g: lid(g, g.rows) }, { g: lid(g, 0, false) },
    // The front is a cover that lifts off by the long finger slot under its top edge.
    { g: panel(g, -0.434, -0.2315, 0.085, 0.085, 0.009, 0.005, g.mid, 3, 8) },
    ...[[-0.076, -0.241], [0.076, -0.241], [-0.076, -0.424], [0.076, -0.424]].flatMap(([x, y]) => put(on(g, x, y, 0.005), screw(0.004))),
    { g: pane(0.082, 0.0115, 0.00575, 0.0016), m: at(0, -0.252, 0.1086), tone: 2 },
  ];
  // Cooling slots on both flanks, one every 14 mm.
  for (const mid of [-0.5, 13.5]) for (const j of row(6)) parts.push({ g: brick(0.05, 0.0012, 0.0042), m: on(g, 0, -0.268 - j * 0.014, 0.0002, mid), tone: 2, fine: true });
  return parts;
}
const waistParts = () => [
  { g: turned([[0.084, -0.19], [0.084, -0.152], [0, -0.152]]), tone: 2 },
  ...row(3).map((j) => ({ g: ring(0.085, 0.0032, 36, 6), m: at(0, -0.184 + j * 0.0085, 0), tone: 6 })),
];

/** A round socket for a cable, standing on y = 0: a square flange with its screws, a collar, and the pins in it. */
const socket = (r, pins) => [
  { g: pane(r * 3, r * 3, r * 0.45, 0.0024, 3), m: M.chain(at(0, 0.0012, 0), Z) },
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([x, z]) => put(at(x * r * 1.12, 0.0022, z * r * 1.12), screw(r * 0.16))),
  { g: turned([[r, 0.002], [r, 0.009], [r * 0.82, 0.009], [r * 0.8, 0.004]]), fine: true },
  { g: disc(r * 0.82), m: at(0, 0.0036, 0), tone: 2, fine: true },
  ...put(at(0, 0.0036, 0), around(pins, r * 0.46, [{ g: turned([[r * 0.085, 0], [r * 0.085, 0.002], [0, 0.002]], 6), fine: true }], 0.3)),
];
/** The same with its dust cap screwed on. */
const capped = (r) => [
  { g: pane(r * 3, r * 3, r * 0.45, 0.0024, 3), m: M.chain(at(0, 0.0012, 0), Z) },
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([x, z]) => put(at(x * r * 1.12, 0.0022, z * r * 1.12), screw(r * 0.16))),
  { g: turned([[r * 1.06, 0.002], [r * 1.06, 0.0085], [r * 0.95, 0.0105], [r * 0.6, 0.0105], [r * 0.56, 0.0095], [0, 0.0095]]), fine: true },
];

function chestParts() {
  const g = loft([
    { y: -0.152, w: 0.198, d: 0.166, r: 0.055 },
    { y: -0.138, w: 0.24, d: 0.192, r: 0.06 },
    { y: -0.07, w: 0.3, d: 0.22, r: 0.062 },
    { y: 0.02, w: 0.347, d: 0.232, r: 0.062 },
    { y: 0.1, w: 0.36, d: 0.224, r: 0.06 },
    { y: 0.142, w: 0.322, d: 0.196, r: 0.06 },
    { y: 0.16, w: 0.256, d: 0.16, r: 0.058 },
  ], { flat: 2 });
  const face = (x, y, off, parts) => put(on(g, x, y, off), parts);
  const parts = [
    { g: skin(g, 0, 4) }, { g: skin(g, 4, 17) }, { g: skin(g, 17, 24) }, { g: lid(g, 24) }, { g: lid(g, 0, false) },
    // The hatch over the computer: a door with a turned lip, hinged on one side and held by two catches on the other.
    { g: panel(g, -0.056, 0.113, 0.112, 0.128, 0.011, 0.004) },
    { g: panel(g, -0.05, 0.107, 0.1066, 0.1216, 0.007, 0.0052) },
  ];
  for (const y of [-0.026, 0.083]) {
    const edge = 0.112 + ((y + 0.056) / 0.169) * 0.016;
    parts.push(...face(edge + 0.0005, y, 0.004, [
      { g: turned([[0, -0.0155], [0.0036, -0.0155], [0.0036, 0.0155], [0, 0.0155]], 12), m: M.turnX(Q) },
      ...[-0.0052, 0.0052].map((z) => ({ g: ring(0.0036, 0.0005, 12, 4), m: M.chain(at(0, 0, z), M.turnX(Q)), tone: 2, fine: true })),
      { g: brick(0.016, 0.0016, 0.031), m: at(0.0085, -0.0036, 0) },
    ]), ...[-0.0095, 0.0095].flatMap((e) => face(edge + 0.0105, y + e, 0.0012, screw(0.0024))));
    // A quarter turn of the slot opens a catch.
    parts.push(...face(-edge + 0.0185, y, 0.0052, [
      { g: turned([[0.0083, 0], [0.0083, 0.0018], [0.0073, 0.0028], [0, 0.0028]]), along: FLAT },
      { g: turned([[0.0052, 0.0028], [0.0052, 0.0036], [0, 0.0036]], 16), along: FLAT, fine: true },
      { g: brick(0.0015, 0.0006, 0.0086), m: at(0, 0.0038, 0), tone: 2, fine: true },
    ]));
  }
  // Under the hatch, on the casting itself: two sockets on one side and a row of air slots on the other, one every 8 mm.
  parts.push(...face(-0.072, -0.089, 0, socket(0.0104, 6)), ...face(-0.0355, -0.0885, 0, capped(0.0068)));
  for (const j of row(10)) parts.push({ g: brick(0.0032, 0.0012, 0.026), m: on(g, 0.012 + j * 0.008, -0.0885, 0.0002), tone: 2, fine: true });
  // Shoulder bosses, collar, lifting eyes.
  for (const s of SIDES) {
    parts.push(...put(M.chain(at(s * 0.165, SHOULDER[1], 0), out(s)), [
      { g: turned([[0.0745, -0.012], [0.0745, 0.0165], [0.072, 0.02], [0.0605, 0.02], [0.059, 0.016], [0, 0.016]]) },
      ...put(at(0, 0.0195, 0), around(10, 0.0665, screw(0.0034), 0.15)),
      { g: turned([[0.056, 0.01], [0.056, 0.036], [0, 0.036]]), tone: 2 },
    ]));
    parts.push({ g: turned([[0.011, 0], [0.011, 0.007], [0.007, 0.01], [0, 0.01]]), m: at(s * 0.088, 0.158, 0.03) }, { g: ring(0.0105, 0.0028, 22, 8), m: M.chain(at(s * 0.088, 0.178, 0.03), M.turnY(0.5), Z) });
    parts.push(...put(M.chain(at(s * 0.072, 0.155, -0.05), M.turnX(-0.25)), gland(0.0085)));
  }
  parts.push(
    { g: turned([[0.066, 0.158], [0.066, 0.17], [0.063, 0.173], [0.047, 0.173], [0.045, 0.17], [0, 0.17]]) },
    ...put(at(0, 0.1725, 0), around(8, 0.0555, screw(0.0032), 0.2)),
  );
  return parts;
}
/** The neck's boot: a folded rubber sleeve. */
const neckParts = () => [
  { g: turned([[0.04, 0.17], [0.04, 0.22], [0, 0.22]]), tone: 2 },
  ...row(5).map((j) => ({ g: ring(0.0395, 0.0042, 30, 7), m: at(0, 0.178 + j * 0.0088, 0), tone: 6 })),
];
/** The pan table, and on it one upright that carries the head from the side, as on a survey instrument. */
function panParts() {
  const upright = (() => {
    const [r, y, foot] = [0.037, TILT, 0.046];
    const o = [[-foot, -0.007], [foot, -0.007], [foot, 0.012]];
    for (let j = 0; j <= 18; j += 1) o.push([r * Math.cos((j / 18) * Math.PI), y + r * Math.sin((j / 18) * Math.PI)]);
    o.push([-foot, 0.012]);
    return plate(o, 0.016, 0.4);
  })();
  return [
    { g: turned([[0, -0.012], [0.05, -0.012], [0.053, -0.009], [0.053, 0.008], [0.05, 0.011], [0, 0.011]]) },
    ...put(at(0, -0.001, 0), around(12, 0.0528, [{ g: brick(0.0014, 0.01, 0.004), tone: 2, fine: true }])),
    { g: box(0.168, 0.014, 0.086, 0.004), m: at(0.034, 0.018, 0) },
    { g: upright, m: M.chain(at(ARMX, 0.018, 0), M.turnY(Q)) },
    ...put(M.chain(at(ARMX + 0.008, TILT + 0.018, 0), X), [{ g: turned([[0.0345, 0], [0.0345, 0.006], [0.0325, 0.008], [0, 0.008]]) }, ...put(at(0, 0.008, 0), cap(0.03, 0.02, 8))]),
    { g: puck(0.027, 0.014, 0.001), m: M.chain(at(ARMX - 0.0135, TILT + 0.018, 0), X), tone: 2 },
    ...[0.03, -0.03].flatMap((z) => put(M.chain(at(ARMX + 0.008, 0.034, z), X), screw(0.0038))),
  ];
}
/*
 * What is bolted to the front of the head: a bar with a colour camera in a barrel at its outer end, the window of a depth
 * camera, its projector, and a wide camera. No two are alike and none sits in a dark slot, so that it is a row of
 * instruments and not a pair of eyes.
 */
const BAR = [-0.026, 0.012, 0.096];
const FRONT = 0.0205; // the bar's face, before its middle
const BACK = BAR[2] - 0.0465; // the middle of the colour camera's body
const COLOUR = { x: -0.104, r: 0.0195, out: 0.026 };
const WIDE = { x: 0.079, r: 0.0095, out: 0.0085 };
const DEPTH = { x: -0.022, w: 0.05, h: 0.022 };
const SPARK = 0.031;
function headParts() {
  const g = loft([{ y: -0.06, w: 0.162, d: 0.128, r: 0.008 }, { y: -0.0555, w: 0.172, d: 0.138, r: 0.012 }, { y: 0.0505, w: 0.172, d: 0.138, r: 0.012 }, { y: 0.055, w: 0.162, d: 0.128, r: 0.008 }], { m: 3, k: 4 });
  const parts = [{ g: skin(g, 0, 3) }, { g: skin(g, 3, 6) }, { g: skin(g, 6, 9) }, { g: lid(g, 9) }, { g: lid(g, 0, false) }];
  for (const j of row(15)) parts.push({ g: brick(0.0034, 0.013, 0.108), m: at((j - 7) * 0.0102, 0.061, -0.002) });
  const bar = loft([{ y: -0.0235, w: 0.272, d: 0.033, r: 0.009 }, { y: -0.0205, w: 0.28, d: 0.041, r: 0.012 }, { y: 0.0205, w: 0.28, d: 0.041, r: 0.012 }, { y: 0.0235, w: 0.272, d: 0.033, r: 0.009 }], { m: 3, k: 4 });
  const face = (x, y, z, parts_) => put(M.chain(at(x, y, FRONT + z), Z), parts_);
  parts.push({ g: box(0.12, 0.034, 0.03, 0.004), m: at(0, BAR[1], 0.072), tone: 2 });
  parts.push(...put(at(...BAR), [
    { g: skin(bar, 0, 9) }, { g: lid(bar, 9) }, { g: lid(bar, 0, false) },
    // The barrel stands out past the bar's edges; its focus ring is ribbed.
    ...face(COLOUR.x, 0, 0, [
      { g: turned([[COLOUR.r + 0.0095, -0.02], [COLOUR.r + 0.0095, 0.003], [COLOUR.r + 0.008, 0.0045], [0, 0.0045]]) },
      { g: turned([[COLOUR.r + 0.0065, 0.0045], [COLOUR.r + 0.0065, 0.0155]]), tone: 1 },
      ...put(at(0, 0.01, 0), around(26, COLOUR.r + 0.0066, [{ g: brick(0.0012, 0.0094, 0.0022), tone: 2, fine: true }])),
      { g: turned([[COLOUR.r + 0.0065, 0.0155], [COLOUR.r + 0.005, 0.0165], [COLOUR.r + 0.005, COLOUR.out - 0.001], [COLOUR.r + 0.004, COLOUR.out], [COLOUR.r, COLOUR.out], [COLOUR.r - 0.001, 0.02]]) },
      { g: disc(COLOUR.r), m: at(0, 0.02, 0), tone: 2 }, { g: tube(COLOUR.r * 0.72, COLOUR.r * 0.66, 0.0006, 24, 0.0001), m: at(0, 0.0208, 0), tone: 6, fine: true }, { g: tube(COLOUR.r * 0.34, COLOUR.r * 0.27, 0.0006, 16, 0.0001), m: at(0, 0.0208, 0), tone: 6, fine: true },
    ]),
    { g: pane(DEPTH.w + 0.007, DEPTH.h + 0.007, 0.004, 0.003, 3), m: at(DEPTH.x, 0, FRONT) }, { g: pane(DEPTH.w, DEPTH.h, 0.0022, 0.0012, 3), m: at(DEPTH.x, 0, FRONT + 0.0016), tone: 2 },
    ...face(SPARK, 0, 0, [{ g: turned([[0.0068, 0], [0.0068, 0.0025], [0.0048, 0.0025], [0.0045, 0.001]], 16) }, { g: disc(0.0047, 12), m: at(0, 0.0008, 0), tone: 6 }]),
    ...face(WIDE.x, 0, 0, [
      { g: turned([[WIDE.r + 0.007, 0], [WIDE.r + 0.007, 0.002], [WIDE.r + 0.0035, 0.0035], [WIDE.r + 0.0035, WIDE.out - 0.001], [WIDE.r + 0.0025, WIDE.out], [WIDE.r, WIDE.out], [WIDE.r - 0.0005, 0.006]]) },
      { g: disc(WIDE.r), m: at(0, 0.006, 0), tone: 2 }, { g: tube(WIDE.r * 0.55, WIDE.r * 0.44, 0.0006, 16, 0.0001), m: at(0, 0.0068, 0), tone: 6, fine: true },
    ]),
    ...[[0.115, 0.012], [0.115, -0.012], [0.05, 0.012], [0.05, -0.012]].flatMap(([x, y]) => face(x, y, 0, screw(0.0024))),
  ]));
  // The colour camera's own body, behind the bar, and its cable.
  parts.push({ g: box(0.047, 0.045, 0.052, 0.004), m: at(BAR[0] + COLOUR.x, BAR[1], BACK) }, { g: box(0.0485, 0.0465, 0.004, 0.001), m: at(BAR[0] + COLOUR.x, BAR[1], BACK - 0.012), tone: 1 }, ...put(M.chain(at(BAR[0] + COLOUR.x, BAR[1], BACK - 0.026), M.turnX(-Q)), gland(0.0055)));
  // The blind side, where the upright is not: a round cover over the tilt's encoder.
  parts.push(...put(M.chain(at(-0.086, -0.004, -0.008), L), cap(0.034, 0.007, 6)));
  for (const s of SIDES) parts.push(...put(M.chain(at(s * 0.034, -0.012, -0.068), M.turnX(-Q)), gland(0.0075)));
  return parts;
}

/* The arm's seven pieces, each round its own joint. `s` is 1 for the robot's left and -1 for its right. */
function armParts(s) {
  const cheek = (a, b, h, t) => plate(link(a, b, h, a > 0.05 ? 14 : 11), t);
  const one = [
    ...put(out(s), [
      { g: turned([[0.0655, -0.056], [0.0655, -0.03], [0.064, -0.0285]]) },
      { g: turned([[0.0615, -0.0285], [0.0615, -0.022]]), tone: 2 },
      { g: turned([[0.064, -0.022], [0.0655, -0.02], ...row(9).map((j) => [0.0655 * Math.cos((j / 8) * Q), 0.003 + 0.057 * Math.sin((j / 8) * Q)])], 36, 0.9), along: [0.4, 0.3, 0.9] },
      { g: disc(0.012), m: at(0, 0.0585, 0), tone: 2 },
    ]),
    { g: puck(0.034, 0.142, 0.002), m: Z, tone: 2 },
  ];
  const two = [
    ...SIDES.flatMap((f) => [
      { g: cheek(0.055, 0.043, 0.118, 0.015), m: M.chain(at(0, 0, f * 0.0735), OVER) },
      ...put(M.chain(at(0, 0, f * 0.081), M.turnX(f * Q)), cap(0.0455, 0.013, 8)),
      ...[0.02, -0.02].flatMap((x) => put(M.chain(at(x, -0.096, f * 0.081), M.turnX(f * Q)), screw(0.0038))),
    ]),
    { g: box(0.07, 0.05, 0.134, 0.008), m: at(0, -0.108, 0) },
    { g: turned([[0, -0.15], [0.049, -0.15], [0.0515, -0.1475], [0.0515, -0.132], [0.049, -0.1295], [0, -0.1295]]) },
  ];
  const sleeve = loft([{ y: -0.232, w: 0.072, d: 0.06, r: 0.022 }, { y: -0.215, w: 0.088, d: 0.076, r: 0.03 }, { y: -0.185, w: 0.094, d: 0.086, r: 0.038 }, { y: -0.158, w: 0.098, d: 0.098, r: 0.049 }]);
  const three = [
    { g: turned([[0.046, -0.158], [0.046, -0.149]]), tone: 2 },
    { g: skin(sleeve) }, { g: lid(sleeve, sleeve.rows) }, { g: lid(sleeve, 0, false) },
    ...SIDES.flatMap((f) => [
      { g: cheek(0.0415, 0.037, 0.075, 0.014), m: M.chain(at(f * 0.0475, -0.27, 0), M.turnY(Q)) },
      ...put(M.chain(at(f * 0.0545, -0.27, 0), out(f)), cap(0.0345, 0.015, 6)),
      ...put(M.chain(at(f * 0.0545, -0.208, 0), out(f)), screw(0.0036)),
    ]),
    ...put(M.chain(at(s * 0.046, -0.176, -0.018), M.turnZ(-s * 1.2)), gland(0.007)),
  ];
  const four = [
    { g: puck(0.0375, 0.078, 0.003), m: X }, ...SIDES.map((f) => ({ g: puck(0.0379, 0.0035, 0.0002), m: M.chain(at(f * 0.024, 0, 0), X), tone: 2 })),
    { g: box(0.03, 0.018, 0.012, 0.003), m: at(0, 0, -0.0345) }, ...[-0.009, 0.009].flatMap((x) => put(M.chain(at(x, 0, -0.0405), M.turnX(-Q)), screw(0.0028))),
    { g: turned([[0, -0.062], [0.0295, -0.062], [0.0295, -0.02]]) },
    { g: turned([[0.0365, -0.064], [0.0365, -0.054], [0.0295, -0.05]]), tone: 1 },
  ];
  const round = (y, r) => ({ y, w: 2 * r, d: 2 * r, r });
  const shell = loft([round(-0.212, 0.0345), round(-0.203, 0.0395), round(-0.16, 0.0455), round(-0.11, 0.0478), round(-0.082, 0.0455), round(-0.07, 0.039)], { k: 7, m: 3 });
  const five = [
    { g: turned([[0.0335, -0.075], [0.0335, -0.06]]), tone: 2 },
    { g: skin(shell, 0, 3) }, { g: skin(shell, 3, 12) }, { g: skin(shell, 12, 15) }, { g: lid(shell, 15) }, { g: lid(shell, 0, false) },
    // The panel that looks at you when the forearm is raised.
    { g: panel(shell, -0.185, -0.099, 0.033, 0.036, 0.007, 0.0032, 23.5, 3, 8) },
    ...[[0.0265, -0.1785], [-0.0265, -0.1785], [0.0295, -0.1055], [-0.0295, -0.1055]].flatMap(([x, y]) => put(on(shell, x, y, 0.0032, 23.5), screw(0.003))),
    { g: turned([[0, -0.226], [0.0295, -0.226], [0.0305, -0.224], [0.0305, -0.212]]), tone: 2 },
    { g: turned([[0, -0.236], [0.031, -0.236], [0.0325, -0.234], [0.0325, -0.226], [0, -0.226]]) },
    ...SIDES.flatMap((f) => [
      { g: cheek(0.0255, 0.026, 0.03, 0.0095), m: M.chain(at(f * 0.0295, -0.262, 0), M.turnY(Q)) },
      ...put(M.chain(at(f * 0.034, -0.262, 0), out(f)), cap(0.0215, 0.009, 5)),
    ]),
    ...put(M.chain(at(s * 0.043, -0.098, 0), M.turnZ(-s * 1.35)), gland(0.0062)),
  ];
  const six = [
    { g: puck(0.0235, 0.048, 0.002), m: X },
    { g: turned([[0, -0.046], [0.018, -0.046], [0.018, -0.01]]) },
    { g: turned([[0, -0.05], [0.0285, -0.05], [0.0295, -0.049], [0.0295, -0.0415], [0.018, -0.036]]) },
  ];
  const palm = loft([{ y: -0.127, w: 0.104, d: 0.046, r: 0.012 }, { y: -0.121, w: 0.116, d: 0.058, r: 0.018 }, { y: -0.094, w: 0.112, d: 0.06, r: 0.02 }, { y: -0.081, w: 0.074, d: 0.056, r: 0.024 }], { k: 5, m: 4 });
  const seven = [
    { g: puck(0.0265, 0.006, 0.0008), m: at(0, -0.0525, 0), tone: 2 },
    { g: puck(0.0345, 0.0165, 0.002), m: at(0, -0.0635, 0), tone: 1 },
    ...put(at(0, -0.0635, 0), around(8, 0.0344, put(M.turnZ(-Q), screw(0.0021)), 0.2)),
    { g: puck(0.0295, 0.008, 0.001), m: at(0, -0.0765, 0), tone: 2 },
    { g: skin(palm) }, { g: lid(palm, palm.rows) }, { g: lid(palm, 0, false) },
    ...[palm.mid, palm.mid + 12].flatMap((mid) => [
      { g: panel(palm, -0.1235, -0.0955, 0.0405, 0.0405, 0.004, 0.0026, mid, 2, 6) },
      ...[[0.033, -0.1185], [0.033, -0.1005], [-0.033, -0.1185], [-0.033, -0.1005]].flatMap(([x, y]) => put(on(palm, x, y, 0.0026, mid), screw(0.0025))),
    ]),
    { g: brick(0.118, 0.007, 0.026), m: at(0, -0.1295, 0), tone: 2 },
  ];
  return [one, two, three, four, five, six, seven];
}
/** One finger; its inner face is at x = 0 and it opens towards +x. */
const fingerParts = () => [
  { g: box(0.03, 0.016, 0.046, 0.003), m: at(0.014, -0.1385, 0) },
  { g: plate([[0.0035, -0.2165], [0.0085, -0.2165], [0.0125, -0.203], [0.0165, -0.172], [0.026, -0.153], [0.026, -0.146], [0.0, -0.146], [0.0, -0.163], [0.0035, -0.17]], 0.024, 0.4) },
  { g: box(0.0045, 0.04, 0.021, 0.0015), m: at(0.0018, -0.1935, 0), tone: 2 },
  ...SIDES.flatMap((f) => put(M.chain(at(0.0135, -0.1545, f * 0.012), M.turnX(f * Q)), screw(0.0026))),
];

/* ---- inside ---- */

/**
 * A joint's insides along y: windings at the back, a bearing, a planetary gear at the front, and behind it all the
 * encoder, a slotted wheel on the motor's own shaft with the fork that counts its slots.
 */
function drive(r, h, teeth = 36) {
  const still = [
    { g: tube(r, r * 0.84, h * 0.4), m: at(0, -h * 0.19, 0) },
    ...around(12, r * 0.69, [{ g: brick(r * 0.26, h * 0.46, r * 0.2), m: at(0, -h * 0.19, 0) }]),
    { g: tube(r * 0.5, r * 0.42, h * 0.14, 16), m: at(0, h * 0.06, 0) },
    ...around(9, r * 0.6, [{ g: ball(r * 0.085, 6), m: at(0, h * 0.06, 0) }]),
    { g: tube(r * 0.79, r * 0.7, h * 0.14), m: at(0, h * 0.06, 0) },
    ...[-0.455, -0.53].map((y) => ({ g: brick(r * 0.36, h * 0.022, r * 0.34), m: at(r * 0.86, h * y, 0) })), { g: brick(r * 0.1, h * 0.095, r * 0.34), m: at(r * 1.0, h * -0.4925, 0) },
  ];
  const small = r * 0.27;
  const wheel = put(at(0, -h * 0.49, 0), [{ g: tube(r * 0.9, r * 0.62, h * 0.014, 26, 0.0001) }, { g: tube(r * 0.3, r * 0.08, h * 0.03, 12, 0.0002) },
    ...around(24, r * 0.78, [{ g: brick(r * 0.15, h * 0.02, r * 0.055) }]), ...around(3, r * 0.45, [{ g: brick(r * 0.34, h * 0.012, r * 0.08) }])]);
  return {
    still,
    ring: [{ g: ringGear(teeth, r * 0.8, r, h * 0.28, r * 0.06), m: at(0, h * 0.33, 0) }],
    sun: [{ g: gear(12, small, h * 0.28, r * 0.06, r * 0.1), m: at(0, h * 0.33, 0) }, { g: turned([[r * 0.1, -h * 0.5], [r * 0.1, h * 0.49], [0, h * 0.49]], 10) }, ...wheel],
    planet: [{ g: gear(12, small, h * 0.28, r * 0.06, r * 0.09) }], orbit: r * 0.51, lift: h * 0.33,
  };
}

/** The network: a ball for every node and a wire for every weight. Part n of each is node or weight n. */
function brain(net) {
  const places = [];
  const spread = [[3, 1], [4, 3], [4, 3], [7, 1]];
  const xs = [-0.078, -0.03, 0.03, 0.078];
  spread.forEach(([high, deep], l) => {
    const layer = [];
    for (let d = 0; d < deep; d += 1) for (let h = 0; h < high; h += 1) {
      const pitch = high === 3 ? 0.03 : high === 4 ? 0.0285 : 0.0172;
      const y = ((high - 1) / 2 - h) * pitch + (deep > 1 ? (1 - d) * pitch * 0.33 : 0);
      layer.push([xs[l] + (deep > 1 ? (d - 1) * 0.0115 : 0), y - 0.004, deep > 1 ? (1 - d) * 0.024 : 0.0]);
    }
    places.push(layer);
  });
  const nodes = places.flatMap((layer, l) => layer.map((p) => ({ g: ball(l === 0 ? 0.0072 : 0.0062, 12), m: at(...p) })));
  const wires = [];
  net.w.forEach((rows, l) => rows.forEach((row_, j) => row_.forEach((_, k) => wires.push({ l, j, k, from: places[l][k], to: places[l + 1][j] }))));
  const drawn = (r) => wires.map(({ from, to }) => stick(from, to, r, 3));
  return { nodes, wires, thin: drawn(0.00062), thick: drawn(0.0012) };
}

/** The computer: a graphics card standing on its edge, seen from the side its fan is on, and under it the board that feeds it. */
const FAN = [-0.0435, 0.002, 0.0205];
function computer() {
  const fins = row(13).map((j) => ({ g: brick(0.0013, 0.084, 0.022), m: at(0.0185 + j * 0.0058, 0.003, 0.002) }));
  // Two heat pipes, each out of the cold plate under the fan, through the fins and back.
  const pipe = (y, r) => {
    const turn = row(9).map((j) => { const t = Q - (j / 8) * 2 * Q; return [0.0845 + r * Math.cos(t), y + r * Math.sin(t), 0.0165]; });
    return { g: wire([[0.006, y + r, 0.0165], [0.046, y + r, 0.0165], ...turn, [0.046, y - r, 0.0165], [0.006, y - r, 0.0165]], 0.0031, 8) };
  };
  const card = [
    { g: brick(0.198, 0.1, 0.002), m: at(0.001, 0, -0.0115) },
    { g: brick(0.094, 0.009, 0.0018), m: at(-0.022, -0.0535, -0.0115) },
    { g: plate(rounded(0.1, 0.096, 0.008, 4), 0.024, 0.9), m: at(-0.0465, 0.002, 0.003) },
    ...[[-0.0895, 0.044], [-0.0895, -0.04], [-0.0035, 0.044], [-0.0035, -0.04]].flatMap(([x, y]) => put(M.chain(at(x, y, 0.015), Z), screw(0.0019))),
    { g: tube(0.0435, 0.0405, 0.011, 40, 0.0008), m: M.chain(at(FAN[0], FAN[1], 0.0195), Z) },
    ...fins, pipe(0.0245, 0.0075), pipe(-0.0185, 0.0075),
    // The plate that bolts to the case, with its sockets, and the plug that brings the power.
    { g: brick(0.0016, 0.122, 0.04), m: at(0.1015, 0.003, 0.002) }, { g: brick(0.013, 0.0016, 0.04), m: at(0.1075, 0.0645, 0.002) },
    ...[0.034, 0.008, -0.018].map((y) => ({ g: brick(0.0024, 0.018, 0.0075), m: at(0.1028, y, 0.004) })),
    { g: brick(0.026, 0.0095, 0.012), m: at(0.062, 0.0535, -0.005) },
  ];
  const fingers = row(15).map((j) => ({ g: brick(0.0036, 0.0074, 0.0006), m: at(-0.0655 + j * 0.0062, -0.0536, -0.0102) }));
  const N = 9;
  const blade = plate([[0.009, -0.006], [0.0225, -0.0115], [0.0345, -0.0125], [0.0392, -0.008], [0.0385, 0.0045], [0.0305, 0.003], [0.0195, 0.004], [0.009, 0.006]], 0.0012, 0.9);
  const fan = row(N).map((j) => ({ g: blade, m: M.chain(M.turnZ((j / N) * 4 * Q), M.turnX(0.5)) }));
  const hub = [{ g: turned([[0.0118, -0.004], [0.0118, 0.0045], [0.0105, 0.006], [0, 0.006]], 24), m: Z }, { g: turned([[0.0068, 0.006], [0.0068, 0.0066], [0, 0.0066]], 18), m: Z }];
  return { card, fingers, fan, hub };
}
function powerBoard() {
  // A choke: a ring wound with flat wire.
  const choke = (x, y) => put(M.chain(at(x, y, 0.0065), Z), [{ g: tube(0.0145, 0.0068, 0.008, 24, 0.0006) }, ...around(11, 0.0107, [{ g: brick(0.0094, 0.0104, 0.0026) }], 0.2)]);
  // A capacitor's can, end on, with the cross pressed into it where it is to give way first.
  const can = (x, y, r) => put(M.chain(at(x, y, 0.001), Z), [{ g: puck(r, 0.017, 0.0008, 18), m: at(0, 0.0085, 0) }, ...[0.8, 2.37].map((a) => ({ g: brick(r * 1.25, 0.0008, 0.0009), m: M.chain(at(0, 0.0172, 0), M.turnY(a)) }))]);
  return [
    { g: brick(0.158, 0.046, 0.002) },
    ...[[-0.0745, 0.0185], [-0.0745, -0.0185], [0.0745, 0.0185], [0.0745, -0.0185]].map(([x, y]) => ({ g: disc(0.0022, 10), m: M.chain(at(x, y, 0.001), Z) })),
    ...choke(-0.0265, 0.001), ...choke(0.0065, 0.001),
    ...[0.0115, -0.0115].map((y) => can(0.034, y, 0.0078)).flat(), ...[0.0115, -0.0115].map((y) => can(0.0525, y, 0.0078)).flat(),
    ...row(4).flatMap((j) => [{ g: brick(0.0062, 0.0074, 0.003), m: at(0.0675, 0.0155 - j * 0.0103, 0.0025) }]),
    // The terminals that the battery's two leads are screwed to.
    { g: brick(0.02, 0.034, 0.011), m: at(-0.0595, 0, 0.0065) }, ...[0.008, -0.008].flatMap((y) => put(M.chain(at(-0.0595, y, 0.012), Z), screw(0.0042))),
  ];
}

/**
 * Twelve cells in two rows, all in one string: each stands the other way up from the one before, and a bar joins it to the
 * next. The string starts and ends at the same side, where its two leads leave.
 */
const CELL = { r: 0.0132, h: 0.064, pitch: 0.028, rows: 0.0395 };
const cellAt = (i, up) => [(i - 2.5) * CELL.pitch, up * CELL.rows, 0];
function battery() {
  const { r, h, pitch, rows } = CELL;
  const line = [[0, -h / 2], [r, -h / 2], [r, h / 2 - 0.0095], [r - 0.0014, h / 2 - 0.0075], [r, h / 2 - 0.0055], [r, h / 2 - 0.001], [r - 0.001, h / 2], [r * 0.42, h / 2], [r * 0.42, h / 2 + 0.002], [0, h / 2 + 0.002]];
  const cells = [];
  const marks = [];
  const bars = [];
  const bar = (x, y, w, tall = 0.008) => bars.push({ g: brick(w, tall, 0.0014), m: at(x, y, r + 0.0012) });
  for (const up of SIDES) for (const i of row(6)) {
    const plus = i % 2 ? -1 : 1; // which end is the + one
    const [x, y] = cellAt(i, up);
    cells.push({ g: turned(line, 18), m: M.chain(at(x, y, 0), plus > 0 ? M.one() : M.turnX(2 * Q)) });
    marks.push({ g: brick(0.0082, 0.0017, 0.0008), m: at(x, y + plus * 0.0135, r + 0.0002) }, { g: brick(0.0017, 0.0082, 0.0008), m: at(x, y + plus * 0.0135, r + 0.0002) }, { g: brick(0.0082, 0.0017, 0.0008), m: at(x, y - plus * 0.0155, r + 0.0002) });
  }
  const end = h / 2 - 0.0005;
  for (const up of SIDES) {
    // Outer ends join 1-2, 3-4, 5-6, inner ends 2-3, 4-5.
    for (const i of [0, 2, 4]) bar(((i - 2.5) + 0.5) * pitch, up * (rows + end), pitch + 0.0125);
    for (const i of [1, 3]) bar(((i - 2.5) + 0.5) * pitch, up * (rows - end), pitch + 0.0125);
  }
  bars.push({ g: brick(0.0095, 2 * (rows - end) + 0.009, 0.0014), m: at(2.5 * pitch, 0, r + 0.0012) });
  const ends = SIDES.map((up) => ({ g: brick(0.0125, 0.0078, 0.0014), m: at(-2.5 * pitch - 0.003, up * (rows - end), r + 0.0012) }));
  const tray = [
    ...[rows + h / 2 + 0.0052, -rows - h / 2 - 0.0052].map((y) => ({ g: brick(6 * pitch + 0.012, 0.0042, 2 * r + 0.008), m: at(0, y, 0) })),
    ...SIDES.map((e) => ({ g: brick(0.0036, 2 * rows + h + 0.0145, 0.009), m: at(e * (3 * pitch + 0.0042), 0, -0.004) })),
  ];
  return { cells, marks, bars: [...bars, ends[0], ...tray], plus: [ends[1]] };
}

/** A glass, seen from its side as on a drawing of a camera. Along y, and without hatching: it is clear. */
const CLEAR = [0, 0, 0];
const glass = (r, thick, y) => ({ g: turned([[0, -thick], [r * 0.5, -thick * 0.8], [r * 0.85, -thick * 0.45], [r, -thick * 0.2], [r, thick * 0.2], [r * 0.85, thick * 0.45], [r * 0.5, thick * 0.8], [0, thick]], 26), m: at(0, y, 0), along: CLEAR });
/** What is in the bar and behind it: the glasses of two cameras, the chips they throw their pictures on, and a board. */
function optics() {
  const into = (x, z, parts) => put(M.chain(at(BAR[0] + x, BAR[1], BAR[2] + z), Z), parts);
  const [r, w] = [COLOUR.r, WIDE.r];
  const hoop = (r_, y, h = 0.0022, n = 26) => ({ g: tube(r_ * 1.13, r_ * 1.02, h, n, 0.0003), m: at(0, y, 0), along: CLEAR });
  const posts = SIDES.flatMap((e) => SIDES.map((f) => stick([e * r * 0.8, -0.055, f * r * 0.8], [e * r * 0.8, 0.0255, f * r * 0.8], 0.0009, 5)));
  const chip = (wide, high, n, k) => [
    { g: brick(wide, 0.0014, high), along: CLEAR },
    ...row(n).map((j) => ({ g: brick(0.0007, 0.0006, high * 0.86), m: at((j - (n - 1) / 2) * (wide / (n + 0.4)), 0.001, 0), along: CLEAR })),
    ...row(k).map((j) => ({ g: brick(wide * 0.9, 0.0006, 0.0007), m: at(0, 0.001, (j - (k - 1) / 2) * (high / (k + 0.4))), along: CLEAR })),
  ];
  return {
    lenses: [
      ...into(COLOUR.x, 0, [glass(r, r * 0.3, 0.036), hoop(r, 0.029), glass(r * 0.84, r * 0.24, 0.012), hoop(r * 0.84, 0.006), glass(r * 0.68, r * 0.22, -0.013), hoop(r * 0.68, -0.019), ...posts, { g: brick(0.039, 0.0014, 0.037), m: at(0, -0.0555, 0) }]),
      ...into(WIDE.x, 0, [glass(w, w * 0.34, 0.0235), hoop(w, 0.019, 0.002, 18), glass(w * 0.7, w * 0.26, 0.0095), { g: brick(0.016, 0.0014, 0.014), m: at(0, -0.006, 0) }]),
      ...into(DEPTH.x, 0.0155, chip(0.046, 0.019, 9, 4)),
      ...into(SPARK, 0.014, [{ g: turned([[0.0042, -0.004], [0.0042, 0.002], [0, 0.005]], 12) }]),
      { g: brick(0.196, 0.033, 0.0014), m: at(BAR[0] + 0.027, BAR[1], BAR[2] - 0.0155), along: CLEAR },
      ...[[0.046, 0.011, 0.012], [0.104, 0.016, 0.016], [0.118, 0.006, 0.02]].map(([x, a, b]) => ({ g: brick(a, b, 0.003), m: at(BAR[0] + x, BAR[1], BAR[2] - 0.0132) })),
    ],
    chip: into(COLOUR.x, -0.0535, chip(0.025, 0.0195, 5, 3)),
  };
}

/** The board behind the forearm's panel, which drives the motors on either side of it. Its parts look to the back. */
const driver = () => [
  { g: brick(0.048, 0.08, 0.0016), m: at(0, -0.1435, -0.0315) },
  ...[[0, -0.137, 0.02, 0.02], [-0.0145, -0.1665, 0.009, 0.011], [0, -0.1665, 0.009, 0.011], [0.0145, -0.1665, 0.009, 0.011], [0.0165, -0.1125, 0.009, 0.007], [-0.012, -0.1125, 0.016, 0.006]].map(([x, y, w, h]) => ({ g: brick(w, h, 0.0032), m: at(x, y, -0.0339) })),
  ...SIDES.flatMap((e) => row(5).map((j) => ({ g: brick(0.003, 0.0011, 0.0012), m: at(e * 0.0117, -0.1292 - j * 0.0039, -0.0329) }))),
];

/** The forearm's wires, from the plug at the elbow side by side to the wrist, `n` of them, held by three combs. */
function ribbon(s, n = 5) {
  const way = Q - s * 0.5; // a little off the front, towards the outside, round y from x
  const side = (r, y, a) => [r * Math.cos(a), y, r * Math.sin(a)];
  const wires = row(n).map((j) => {
    const a = way + (j - (n - 1) / 2) * 0.21 * s;
    const plug = [s * 0.037, -0.0965 - Math.abs(j - (n - 1) / 2) * 0.0012, (j - (n - 1) / 2) * 0.0016];
    return { g: wire([...curve(plug, [-s * 0.006, -0.012, 0.006], side(0.0385, -0.128, a), [0, 0.014, 0], 8), side(0.0385, -0.15, a), side(0.0385, -0.17, a), side(0.0365, -0.188, a), side(0.03, -0.202, a), side(0.0225, -0.213, a), side(0.0195, -0.226, a)], 0.00185, 6) };
  });
  const combs = [-0.136, -0.172].map((y) => {
    const arc = row(9).map((j) => side(0.0385, y, way + (j / 8 - 0.5) * 0.21 * (n + 0.35)));
    return { g: wire(arc, 0.0033, 6) };
  });
  return [...wires, ...combs];
}

/* ---- all of it ---- */

/** Builds every mesh once. `place(state)` then says where everything is. */
export function build(ink, net) {
  const mesh = (parts) => ink.solid(parts);
  const outer = {
    column: mesh(bellyParts()), waist: mesh(waistParts()), chest: mesh(chestParts()), neck: mesh(neckParts()), pan: mesh(panParts()), head: mesh(headParts()), finger: mesh(fingerParts()),
    arms: SIDES.map((s) => armParts(s).map(mesh)),
  };
  const drives = [drive(0.05, 0.1, 40), drive(0.0345, 0.074), drive(0.0205, 0.043, 28)].map((d) => ({ ...d, still: mesh(d.still), ring: mesh(d.ring), sun: mesh(d.sun), planet: mesh(d.planet) }));
  const thought = brain(net);
  const [pc, cells, eyes] = [computer(), battery(), optics()];
  const inner = {
    nodes: mesh(thought.nodes), wires: mesh(thought.thin), strong: mesh(thought.thick),
    card: mesh(pc.card), fingers: mesh(pc.fingers), fan: mesh(pc.fan), hub: mesh(pc.hub), power: mesh(powerBoard()),
    cells: mesh(cells.cells), marks: mesh(cells.marks), bars: mesh(cells.bars), plus: mesh(cells.plus),
    lenses: mesh(eyes.lenses), chip: mesh(eyes.chip),
  };
  // The grip's motor, its pinion, the two racks that it pushes apart, each fixed to a finger, and the force cells that the fingers hang from.
  inner.squeeze = mesh([
    { g: tube(0.0145, 0.0115, 0.03), m: at(0, -0.1, 0) }, { g: coil(0.0095, 0.0013, 0.026, 7, 5), m: at(0, -0.1, 0) }, { g: puck(0.003, 0.044, 0.0005, 10), m: at(0, -0.103, 0) },
    { g: puck(0.0145, 0.005, 0.001), m: at(0, -0.083, 0) },
  ]);
  inner.pinion = mesh([{ g: gear(14, 0.0098, 0.006, 0.0021, 0.003), m: at(0, -0.124, 0) }]);
  inner.rack = mesh([{ g: brick(0.052, 0.0055, 0.0035), m: at(-0.022, -0.124, -0.0133) }, ...row(12).map((j) => ({ g: brick(0.0018, 0.0052, 0.0028), m: at(-0.0455 + j * 0.0044, -0.124, -0.0103) }))]);
  // A force cell: a block with a waisted hole, and the zigzag of its gauge.
  const zig = row(9).map((j) => [0.0052 + (j % 2) * 0.0066, -0.1535 - j * 0.0019, 0.0112]);
  inner.cell = mesh([
    { g: brick(0.02, 0.012, 0.014), m: at(0.013, -0.139, 0) }, ...[0.0085, 0.0175].map((x) => ({ g: tube(0.0046, 0.003, 0.0145, 14, 0.0003), m: M.chain(at(x, -0.139, 0), Z) })),
    ...zig.slice(1).map((p, j) => stick(zig[j], p, 0.0006, 4)),
    { g: wire(curve([0.008, -0.153, 0.0112], [0, 0.012, 0], [0.004, -0.126, 0.004], [0, -0.006, 0.004], 8), 0.0008, 5) },
  ]);
  inner.ft = mesh([{ g: tube(0.0265, 0.022, 0.009, 24, 0.0005), m: at(0, -0.0635, 0) }, ...put(at(0, -0.0635, 0), around(3, 0.014, [{ g: brick(0.016, 0.004, 0.0045) }])), { g: tube(0.0075, 0.005, 0.01, 14, 0.0004), m: at(0, -0.0635, 0) }]);

  // The harness. It rises from the column through the chest, and parts there to the neck and both shoulders.
  const loom = [];
  for (const s of SIDES) row(3).forEach((j) => loom.push({ g: wire([[s * (0.012 + j * 0.008), -0.15, -0.045], ...curve([s * (0.012 + j * 0.008), -0.1, -0.045], [0, 0.09, 0], [s * 0.2, 0.085 + (j - 1) * 0.008, -0.01], [-s * 0.09, 0, -0.02], 14)], 0.0026, 6) }));
  [-1, 0, 1].forEach((j) => loom.push({ g: wire(curve([j * 0.009, -0.15, -0.055], [0, 0.12, 0], [j * 0.007, 0.235, -0.004], [0, -0.09, 0], 16), 0.0026, 6) }));
  const ties = [-0.11, -0.06, 0.13, 0.19].map((y) => ({ g: tube(0.021, 0.0185, 0.005, 18, 0.0004), m: M.chain(at(0, y, y > 0.1 ? -0.022 + (y - 0.13) * 0.2 : -0.05), M.scale(y > 0.1 ? 0.7 : 1.5, 1, 0.62)) }));
  inner.loom = mesh([...loom, ...ties]);
  // In the column the two rows of wires lie flat behind the battery, and its own two leads join them on the way up.
  inner.trunk = mesh([
    ...row(6).map((j) => ({ g: wire([[(j - 2.5) * 0.0092, -0.44, -0.05], [(j - 2.5) * 0.0092, -0.3, -0.05], [(j - 2.5) * 0.0092, -0.215, -0.05], [(j - 2.5) * 0.0084, -0.145, -0.046]], 0.0028, 6) })),
    ...[-0.4, -0.33, -0.235].map((y) => ({ g: brick(0.064, 0.006, 0.011), m: at(0, y, -0.05) })),
  ]);
  // The frame that the computer is bolted to.
  inner.frame = mesh([
    ...SIDES.map((s) => ({ g: brick(0.008, 0.25, 0.018), m: at(s * 0.093, -0.005, -0.03) })),
    ...[0.098, -0.118].map((y) => ({ g: brick(0.2, 0.008, 0.018), m: at(0, y, -0.03) })),
  ]);
  inner.turret = mesh([{ g: ringGear(60, 0.064, 0.074, 0.012, 0.003), m: at(0, -0.166, 0) }, ...around(18, 0.079, [{ g: ball(0.004, 6), m: at(0, -0.178, 0) }])]);
  inner.pinch = mesh([{ g: gear(14, 0.016, 0.012, 0.003, 0.004) }, { g: puck(0.014, 0.05, 0.002), m: at(0, -0.034, 0) }]);
  inner.neck = mesh([{ g: ringGear(44, 0.039, 0.046, 0.009, 0.0026) }, ...around(14, 0.0425, [{ g: ball(0.0026, 6), m: at(0, -0.008, 0) }])]);
  // Out of the upper arm through the plug that the hose starts from.
  const arch = (s) => row(3).map((j) => ({ g: wire(curve([(j - 1) * 0.0055 * s, -0.092, 0.0345], [0, -0.07, 0.002], [s * 0.041, -0.1755 - (j - 1) * 0.0035, -0.016 + (j - 1) * 0.002], [s * 0.003, 0.022, 0.024], 12), 0.0019, 6) }));
  inner.upper = SIDES.map((s) => mesh(arch(s)));
  inner.ribbon = SIDES.map((s) => mesh([...ribbon(s), ...driver()]));

  const hoses = { elbow: SIDES.map(() => hose(ink, 0.0052)), shoulder: SIDES.map(() => hose(ink, 0.0066)), neck: SIDES.map(() => hose(ink, 0.0056)), lead: SIDES.map(() => hose(ink, 0.0034, 14, 7)), cross: SIDES.map(() => hose(ink, 0.0021, 18, 6)) };
  const vals = { nodes: new Float32Array(320), wires: new Float32Array(320), strong: new Float32Array(320) };
  const now = { nodes: new Float32Array(320), wires: new Float32Array(320) }; // the same, dimmed while the lens is on another part
  const lines = thought.wires;
  const rank = new Float32Array(lines.length);
  const STRONG = 12;
  /** Sets every node's and wire's light to what is passing through it, and picks out the strongest wires. */
  function show(layers) {
    let n = 0;
    layers.forEach((layer) => layer.forEach((v) => { vals.nodes[n] = Math.min(1, Math.abs(v)); n += 1; }));
    lines.forEach(({ l, j, k }, e) => { rank[e] = Math.abs(net.w[l][j][k] * layers[l][k]) * 0.8; vals.wires[e] = Math.min(1, rank[e]); vals.strong[e] = rank[e]; });
    const least = rank.sort()[lines.length - STRONG];
    // One that is about to join them comes up by degrees.
    for (let e = 0; e < lines.length; e += 1) vals.strong[e] = Math.max(0, Math.min(1, (vals.strong[e] / least - 0.8) * 5));
  }

  /** A motor and its gears, its joint at angle `q`. `ratio` is how many turns it makes for one of the joint. */
  const actuator = (d, m, q, ratio, { firm = 1, warm = 0 }, list) => {
    const { still, ring: fixed, sun, planet, orbit, lift } = drives[d];
    list.push({ mesh: still, m, line: 0.66 * firm }, { mesh: fixed, m, line: (0.66 + 0.34 * warm) * firm, warm }, { mesh: sun, m: M.mul(m, M.turnY(q * ratio)), line: 0.9 * firm });
    for (let j = 0; j < 3; j += 1) {
      const a = (q * ratio) / 4 + (j * 2 * Math.PI) / 3;
      list.push({ mesh: planet, m: M.chain(m, M.turnY(a), M.move(orbit, lift, 0), M.turnY(-q * ratio * 0.9 + 0.26)), line: 0.9 * firm });
    }
  };

  /**
   * Where everything is. `s` is { base, turn, pan, tilt, arms: [q, q], grip: [g, g], spin, warm }. Side 0 is the robot's left.
   * `warm` says how far the small thing that stands for a part is turned to the accent, 0 to 1.
   */
  function place(s) {
    const body = s.base;
    const torso = M.chain(body, M.turnY(s.turn));
    const neck = M.chain(torso, M.move(...PAN));
    const pan = M.chain(neck, M.turnY(s.pan));
    const head = M.chain(pan, M.move(0, TILT + 0.018, 0), M.turnX(s.tilt));
    const shells = [
      { mesh: outer.column, m: body }, { mesh: outer.waist, m: body }, { mesh: outer.chest, m: torso }, { mesh: outer.neck, m: torso }, { mesh: outer.pan, m: pan }, { mesh: outer.head, m: head },
    ];
    const warm = (part) => Math.max(0, Math.min(1, s.warm?.[part] ?? 0));
    const most = Object.keys(s.warm ?? {}).reduce((a, k) => Math.max(a, warm(k)), 0);
    /** How strongly a part is drawn: what the lens is not on steps back. */
    const firm = (part) => 1 - 0.5 * (most - (part ? warm(part) : 0));
    // The network turns a little against the head, as far as its box allows, so that its layers don't close up.
    const mind = M.mul(head, M.turnY(Math.max(-0.42, Math.min(0.42, -0.6 * Math.atan2(head[8], head[10])))));
    const card = M.mul(torso, CARD);
    const fan = M.chain(card, M.move(...FAN), M.turnZ(-(s.spin ?? 0)));
    const pack = M.mul(body, PACK);
    const dim = firm();
    const [of, head_, chip] = [firm('network'), firm('cameras'), warm('cameras')];
    const [board, cellsOf] = [firm('computer'), firm('battery')];
    for (let n = 0; n < 40; n += 1) now.nodes[n] = vals.nodes[n] * of;
    for (let n = 0; n < lines.length; n += 1) now.wires[n] = vals.wires[n] * of;
    const insides = [
      { mesh: inner.turret, m: body, line: 0.5 * dim }, { mesh: inner.pinch, m: M.chain(body, at(0, -0.166, -0.048), M.turnY(-s.turn * 4)), line: 0.5 * dim }, { mesh: inner.trunk, m: body, line: 0.5 * dim },
      { mesh: inner.loom, m: torso, line: 0.5 * dim }, { mesh: inner.frame, m: torso, line: 0.42 * dim }, { mesh: inner.neck, m: neck, line: 0.7 * dim },
      { mesh: inner.lenses, m: head, line: 0.9 * head_ }, { mesh: inner.chip, m: head, line: head_, warm: chip },
      { mesh: inner.card, m: card, top: true, line: 0.9 * board }, { mesh: inner.fingers, m: card, top: true, line: 0.9 * board, fill: 0.55 * board }, { mesh: inner.fan, m: fan, top: true, line: board }, { mesh: inner.hub, m: fan, top: true, line: board, warm: warm('computer') },
      { mesh: inner.power, m: M.mul(torso, BOARD), top: true, line: 0.85 * board },
      { mesh: inner.cells, m: pack, top: true, line: 0.9 * cellsOf }, { mesh: inner.bars, m: pack, top: true, line: cellsOf, fill: 0.12 * cellsOf }, { mesh: inner.marks, m: pack, top: true, line: 0.01, fill: cellsOf }, { mesh: inner.plus, m: pack, top: true, line: cellsOf, warm: warm('battery') },
      { mesh: inner.wires, m: mind, top: true, line: 0, vals: now.wires }, { mesh: inner.nodes, m: mind, top: 3, line: of, vals: now.nodes },
    ];
    if (warm('network') > 0.01) insides.push({ mesh: inner.strong, m: mind, top: 2, line: 0, vals: vals.strong, warm: warm('network') });
    actuator(1, M.chain(pan, M.move(ARMX + 0.002, TILT + 0.018, 0), X, M.scale(0.72)), s.tilt, 6, { firm: dim }, insides);
    // The battery's two leads, to the board that feeds the computer.
    SIDES.forEach((up, i) => {
      const lead = hoses.lead[i];
      const [leave, come] = LEADS[i];
      lead.set(M.at(pack, [-2.5 * CELL.pitch - 0.008, up * 0.0078, CELL.r + 0.002]), M.dir(pack, leave), M.at(torso, [-0.0605, -0.0875 + up * 0.008, 0.056]), M.dir(torso, come));
      insides.push({ mesh: lead.mesh, m: lead.m, top: true, line: cellsOf, warm: i ? warm('battery') : 0 });
    });
    const spots = {
      head: M.at(head, [0, 0, 0.02]), network: M.at(mind, [0, -0.002, 0]), layers: [0, 0.078].map((x) => M.at(mind, [x, -0.002, 0])), cameras: M.at(head, [BAR[0] - 0.07, BAR[1], BAR[2] - 0.01]), computer: M.at(torso, [0, -0.008, 0.06]), battery: M.at(pack, [0, 0, 0]),
    };
    SIDES.forEach((side, i) => {
      const root = M.chain(torso, M.move(side * SHOULDER[0], SHOULDER[1], SHOULDER[2]));
      const q = s.arms[i];
      const js = pose(q, side).map((m) => M.mul(root, m));
      outer.arms[i].forEach((mesh_, j) => shells.push({ mesh: mesh_, m: js[j] }));
      const g = s.grip[i];
      const [upper, mid, wrist, grip] = ['shoulder', 'elbow', 'wrist', 'hand'].map((k) => ({ firm: firm(k + i), warm: warm(k + i) }));
      const fingers = [M.chain(js[6], M.move(g / 2, 0, 0)), M.chain(js[6], M.turnY(Math.PI), M.move(g / 2, 0, 0))];
      fingers.forEach((m) => {
        shells.push({ mesh: outer.finger, m });
        insides.push({ mesh: inner.cell, m, line: grip.firm }, { mesh: inner.rack, m, line: grip.firm, warm: grip.warm });
      });
      insides.push({ mesh: inner.squeeze, m: js[6], line: grip.firm }, { mesh: inner.pinion, m: M.chain(js[6], M.turnY(-(g / 2) / 0.009)), line: grip.firm, warm: grip.warm }, { mesh: inner.ft, m: js[6], line: 0.85 * grip.firm });
      actuator(0, M.chain(root, M.move(-side * 0.035, 0, 0), out(side)), q[0], 5, { firm: upper.firm }, insides);
      actuator(1, M.chain(js[0], M.move(0, 0, 0.012), Z, M.scale(1.1)), q[1], 5, upper, insides);
      actuator(1, M.chain(js[3], out(side)), q[3], 5, mid, insides);
      actuator(1, M.chain(js[1], at(0, -0.1185, 0), OVER, M.scale(0.9)), q[2], 5, { firm: mid.firm }, insides);
      actuator(1, M.chain(js[3], at(0, -0.107, 0), OVER, M.scale(0.82)), q[4], 5, { firm: mid.firm }, insides);
      actuator(2, M.chain(js[5], out(side)), q[5], 5, wrist, insides);
      insides.push({ mesh: inner.upper[i], m: js[2], line: 0.6 * mid.firm }, { mesh: inner.ribbon[i], m: js[4], line: 0.85 * mid.firm });
      // The hoses that cross the joints, and carry the wires.
      const { elbow, cross, shoulder, neck: nape } = hoses;
      const bend = [M.at(js[2], [side * 0.058, -0.168, -0.018]), V.mul(M.dir(js[2], [side * 0.9, 0.8, -0.2]), 0.09), M.at(js[4], [side * 0.058, -0.095, 0]), V.mul(M.dir(js[4], [side * 0.95, 0.8, 0]), 0.1)];
      elbow[i].set(...bend);
      cross[i].set(...bend);
      shoulder[i].set(M.at(torso, [side * 0.072, 0.175, -0.055]), V.mul(M.dir(torso, [side * 0.25, 1, -0.3]), 0.085), M.at(js[1], [side * 0.03, -0.05, -0.08]), V.mul(M.dir(torso, [side * 0.35, 0.75, -0.55]), 0.1));
      nape[i].set(M.at(torso, [side * 0.032, 0.17, -0.052]), V.mul(M.dir(torso, [side * 0.25, 0.5, -1]), 0.06), M.at(head, [side * 0.034, -0.012, -0.086]), V.mul(M.dir(head, [side * 0.1, -0.15, -1]), 0.055));
      [elbow, shoulder, nape].forEach((kind) => shells.push({ mesh: kind[i].mesh, m: kind[i].m }));
      insides.push({ mesh: cross[i].mesh, m: cross[i].m, line: 0.6 * mid.firm });
      spots[side > 0 ? 'left' : 'right'] = { shoulder: M.at(js[1], [0, 0, 0]), elbow: M.at(js[3], [0, 0, 0]), fore: M.at(js[4], [0, -0.14, 0]), wrist: M.at(js[5], [0, 0, 0]), palm: M.at(js[6], [0, -0.125, 0]), tip: M.at(js[6], [0, -0.205, 0]) };
    });
    return { shells, insides, spots, torso, head };
  }
  return { place, show };
}
const CARD = at(0, 0.0265, 0.052);
const BOARD = at(0, -0.0835, 0.046);
const PACK = at(0.004, -0.285, 0.046);
/** How the battery's leads leave it and how they come to their screws: round the cells, and in through the waist. */
const LEADS = [[[-0.047, 0.067, -0.024], [0.041, -0.088, -0.078]], [[-0.042, 0.045, -0.029], [0.033, -0.101, -0.069]]];
