/**
 * The arm's joints, and the small network that moves them. The page runs it, and it was trained with the same file.
 * All of it is in the arm's own frame: the shoulder at the origin, x outwards, y up, z forwards. Metres and radians.
 */
import { M, V } from './ink.js';

export const ARM = { upper: 0.27, fore: 0.262, hand: 0.205 };
export const LAYERS = [3, 12, 12, 7];
/** Where targets are, and how joint angles are scaled. */
export const REACH = { mid: [-0.14, -0.16, 0.17], half: [0.36, 0.56, 0.14] };
export const MIDDLE = [0, 0.3, 0, 1.7, 0, 0.3, 0];
export const SPAN = [1.5, 1.1, 1.5, 1.35, 1.7, 1.3, 1.9];

/** One matrix a joint, from the shoulder to the hand. `s` is 1 for the robot's left arm and -1 for its right. */
export function pose(q, s = 1) {
  const a = M.turnX(-q[0]);
  const b = M.mul(a, M.turnZ(s * q[1]));
  const c = M.mul(b, M.turnY(s * q[2]));
  const d = M.chain(c, M.move(0, -ARM.upper, 0), M.turnX(-q[3]));
  const e = M.mul(d, M.turnY(s * q[4]));
  const f = M.chain(e, M.move(0, -ARM.fore, 0), M.turnX(-q[5]));
  const g = M.mul(f, M.turnY(s * q[6]));
  return [a, b, c, d, e, f, g];
}
export const AXES = [[-1, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, 1, 0]];

/** Where a hand with nothing to do hangs, from its own shoulder, and how much a target is of that kind: 0 to 1. */
export const REST = [0.0, -0.7, 0.06];
/** Where the elbow is at ease while the hand works. */
export const ELBOW = [0.12, -0.25, 0.02];
const hangs = (y) => Math.max(0, Math.min(1, (-y - 0.46) / 0.12));
/** The way the hand should point when its fingertips are at `t`: straight out from where the elbow is at ease, or straight down. */
export function approach([x, y, z]) {
  const k = hangs(y);
  return V.unit([x - ELBOW[0] + 0.115 * k, y - ELBOW[1], z - ELBOW[2] - 0.05 * k]);
}
/** How far the elbow is from where it wants to be: low, wide and not behind the back while the hand works, close to the body while it hangs. */
export function ease([x, y, z], t) {
  const k = hangs(t[1]);
  return [(1 - k) * Math.min(0, x - 0.1) + k * (x - 0.035), Math.max(0, y + 0.17 + 0.08 * k), (1 - k) * Math.min(0, z + 0.06) + k * (z + 0.03)];
}

/** Runs the network. Returns every layer's activations, the last being the joints before scaling. */
export function think({ w, b }, t) {
  const out = [t.map((v, j) => (v - REACH.mid[j]) / REACH.half[j])];
  w.forEach((rows, l) => {
    const from = out[l];
    out.push(rows.map((row, j) => Math.tanh(row.reduce((s, v, k) => s + v * from[k], b[l][j]))));
  });
  return out;
}
export const joints = (layers) => layers.at(-1).map((v, j) => MIDDLE[j] + v * SPAN[j]);
