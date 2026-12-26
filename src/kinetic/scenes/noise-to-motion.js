import { along, between, box, clamp, curve, distance, hatch, move, random, ring } from '../geometry.js';

/**
 * Gemma-Le from end to end: a camera and a sentence go in, and fifty passes turn
 * eight scattered points into eight steps for the arm. The passes are a real
 * diffusion run backwards, with the exact answer for five hand-drawn reaches in
 * place of the network. The arm's joints are solved so that its fingers keep to
 * the path. The scene is drawn, not logged from the policy.
 */
const TABLE = 306;
const SHOULDER = [520, 246];
const [UPPER, FORE, HAND] = [192, 190, 52];
const [REST, GRASP, LIFT, CUBE] = [[404, 176], [150, 288], 66, 38];
const [PASSES, STEPS, SEED] = [50, 8, 54943];

/** Five ways to reach for the cube: all start by the arm and come down on it from above. */
const REACHES = [[0, 0], [-46, -14], [40, 20], [-16, 38], [24, -22]].map(([a, b]) =>
  curve((v) => {
    const u = 1 - v;
    return [0, 1].map((n) => u ** 3 * REST[n] + 3 * u * u * v * [300 + a, 98 + b][n] + 3 * u * v * v * [146 + a / 3, 100 + b][n] + v ** 3 * GRASP[n]);
  }, 0.07, 1, STEPS - 1));

/** The eight points after every pass, from pure noise to one clean reach. */
export function denoise() {
  const [middle, width] = [[285, 168], [135, 60]];
  const r = random(SEED);
  const normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const reaches = REACHES.map((points) => points.flatMap((p) => p.map((v, n) => (v - middle[n]) / width[n])));
  let x = reaches[0].map(normal);
  const passes = [x];
  for (let pass = 0; pass < PASSES; pass += 1) {
    // How much is path and how much is noise, before this pass and after it.
    const [now, next] = [pass, pass + 1].map((k) => (Math.PI / 2) * (1 - k / PASSES));
    // The best guess at the clean path is all five, weighted by how well each one fits.
    const miss = reaches.map((reach) => x.reduce((sum, v, n) => sum + (v - Math.cos(now) * reach[n]) ** 2, 0) / (2 * Math.sin(now) ** 2));
    const fits = miss.map((d) => Math.exp(Math.min(...miss) - d));
    const all = fits.reduce((a, b) => a + b);
    const clean = x.map((_, n) => reaches.reduce((sum, reach, k) => sum + (fits[k] / all) * reach[n], 0));
    x = x.map((v, n) => Math.cos(next) * clean[n] + (Math.sin(next) * (v - Math.cos(now) * clean[n])) / Math.sin(now));
    passes.push(x);
  }
  return Array.from({ length: STEPS }, (_, k) => passes.map((p) => [0, 1].map((n) => middle[n] + width[n] * p[2 * k + n])));
}

/** Where the elbow must be for the wrist to be at `wrist`: two sides and the distance make a triangle. */
export function elbowFor(wrist) {
  const far = distance(SHOULDER, wrist);
  const bend = Math.acos((UPPER ** 2 + far ** 2 - FORE ** 2) / (2 * UPPER * far));
  const turn = Math.atan2(wrist[1] - SHOULDER[1], wrist[0] - SHOULDER[0]) + bend;
  return [SHOULDER[0] + UPPER * Math.cos(turn), SHOULDER[1] + UPPER * Math.sin(turn)];
}

/** A limb that tapers from one joint to the next. */
function limb([ax, ay], [bx, by], from, to) {
  const turn = Math.atan2(by - ay, bx - ax);
  return [...ring([ax, ay], from, turn + Math.PI / 2, turn + 1.5 * Math.PI, 12), ...ring([bx, by], to, turn - Math.PI / 2, turn + Math.PI / 2, 12)];
}

function arm(s, hand, open) {
  const wrist = [hand[0], hand[1] - HAND];
  const elbow = elbowFor(wrist);
  const solid = (points) => {
    s.line(points, { close: true, stroke: 'paper', w: 4 });
    s.fill(points);
  };
  const joint = (at, r) => {
    s.dot(at, r, 'ink', { stroke: 'paper', w: 2 });
    s.dot(at, r * 0.5, 'paper');
    s.dot(at, r * 0.22, 'ink');
  };
  solid([[488, TABLE - 1], [500, 262], [540, 262], [552, TABLE - 1]]);
  solid(limb(elbow, wrist, 14, 9));
  solid(limb(SHOULDER, elbow, 22, 15));
  s.line([between(SHOULDER, elbow, 0.2), between(SHOULDER, elbow, 0.84)], { stroke: 'paper', w: 2 });
  s.line([between(elbow, wrist, 0.18), between(elbow, wrist, 0.86)], { stroke: 'paper', w: 1.6 });
  joint(SHOULDER, 24);
  joint(elbow, 17);
  const [x, y] = wrist;
  const gap = CUBE / 2 + 6 * open;
  const finger = [[0, 22], [9, 22], [8, 46], [3, HAND + 9], [-1, HAND + 9], [-1, 42], [0, 40]];
  for (const side of [-1, 1]) solid(finger.map(([a, b]) => [x + side * (gap + a), y + b]));
  solid([[-7, 0], [7, 0], [9, 13], [gap + 10, 21], [gap + 10, 30], [-gap - 10, 30], [-gap - 10, 21], [-9, 13]].map(([a, b]) => [x + a, y + b]));
  joint(wrist, 11);
}

export default {
  id: 'noise-to-motion',
  seconds: 15.6,
  still: 10.93,
  beats: [
    { at: 0, say: 'One camera looks at the table, and one sentence says what to do.' },
    { at: 2.6, say: 'The policy starts from noise: eight points, scattered anywhere.' },
    { at: 4.4, say: 'Pass after pass nudges them, until they line up into a way to reach the cube.' },
    { at: 9.2, say: 'Now they are eight steps, and the arm bends its joints to follow them.' },
    { at: 12.2, say: 'The hand closes on the cube and lifts it. Then the policy looks again.' },
  ],

  setup: denoise,

  draw(s, t, trails) {
    const back = move(t, 14.7, 0.9);
    const scene = box(24, 24, 592, TABLE - 24);
    s.wash(scene, [[320, 24], s.mix('paper', 'muted', 0.62)], [[320, 260], 'paper']);

    // The camera, and what it can see.
    const looking = move(t, 0.4, 0.9) * (1 - move(t, 3.4, 1)) * 0.75;
    s.fill([[86, 86], [40, TABLE], [372, TABLE]], 'paper', { alpha: looking });
    s.line([[66, 24], [66, 62]], { w: 6, cap: 'butt' });
    s.group({ at: [66, 64], turn: 0.98 }, () => {
      const [body, hood] = [box(-23, -13, 37, 26), [[16, -8], [29, -13], [29, 13], [16, 8]]];
      for (const part of [body, hood]) s.line(part, { close: true, stroke: 'paper', w: 3 });
      for (const part of [body, hood]) s.fill(part);
      s.line([[-15, -7], [6, -7]], { stroke: 'paper', w: 1.5 });
    });

    s.fill(box(24, TABLE, 592, 376 - TABLE));
    s.line([[24, TABLE + 6], [616, TABLE + 6]], { stroke: 'paper', w: 1.1, cap: 'butt' });
    const bin = [[262, 256], [350, 256], [340, TABLE - 2], [272, TABLE - 2]];
    s.fill(bin);
    s.group({ clip: bin }, () => s.lines([...hatch(bin, 8, 0.9), ...hatch(bin, 8, -0.9)], { stroke: 'paper', w: 1.1 }));
    s.fill(box(256, 249, 100, 9));

    // Each trail leaves a dot for every pass.
    const pass = clamp((t - 3.7) / 5) * PASSES;
    const whole = Math.floor(pass);
    const points = trails.map((trail) => between(trail[whole], trail[Math.min(PASSES, whole + 1)], pass - whole));
    const there = move(t, 2.6, 0.8) * (1 - back);
    const held = move(t, 12.7, 1.1);
    for (const trail of trails) s.dots(trail.slice(0, whole + 1), 1.25, 'muted', { alpha: there * (1 - 0.6 * held) });

    const path = [REST, ...trails.map((trail) => trail.at(-1))];
    // Softer than `move` at both ends, so that the arm swings and does not dart.
    const swing = clamp((t - 9.4) / 2.8);
    const gone = swing * swing * (3 - 2 * swing);
    const cube = ([x, y]) => {
      const face = box(x - CUBE / 2, y + 18 - CUBE, CUBE, CUBE);
      s.fill(face, 'paper');
      s.lines(hatch([face[1], face[2], face[3]], 5, -Math.PI / 4), { w: 1.2 });
      s.line(face, { close: true, w: 2.4, join: 'miter' });
    };
    const lift = LIFT * held;
    s.group({ alpha: 1 - back }, () => cube([GRASP[0], GRASP[1] - lift]));
    s.group({ alpha: back }, () => cube(GRASP));

    // A step is a solid dot until the hand has been there.
    s.line(path.slice(1), { p: move(t, 8.8, 0.6), stroke: 'seal', w: 1.8, alpha: there * (1 - held) });
    const upTo = path.map((_, k) => path.slice(1, k + 1).reduce((sum, p, n) => sum + distance(path[n], p), 0));
    points.forEach((point, k) => {
      const used = clamp((gone * upTo.at(-1) - upTo[k + 1]) / 10 + 1);
      s.dot(point, 6, s.mix('seal', 'paper', used), { stroke: s.mix('paper', 'seal', used), w: 1.9, alpha: there * (1 - held) });
    });

    const [x, y] = along(path, gone);
    s.group({ alpha: 1 - back }, () => arm(s, [x, y - lift], 1 - move(t, 12.2, 0.5)));
    s.group({ alpha: back }, () => arm(s, REST, 1));

    const said = '“pick up the cube”';
    const words = { face: 'serif', italic: true, size: 27, fill: 'paper' };
    const spoken = said.slice(0, Math.round(said.length * clamp((t - 0.8) / 1.4)));
    if (spoken) s.text(spoken, 320 - s.measure(said, words) / 2, 350, { ...words, alpha: (1 - move(t, 3, 0.4) + move(t, 9.2, 0.4)) * (1 - back) });
    s.text(`pass ${Math.max(1, Math.min(PASSES, whole + 1))} of ${PASSES}`, 320, 349, { anchor: 'middle', size: 24, fill: 'paper', alpha: move(t, 3.4, 0.3) * (1 - move(t, 8.8, 0.4)) });
  },
};
