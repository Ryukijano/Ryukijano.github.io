/** Where seven joints have to be for a hand to be somewhere, and the picture of it. */
import { M, V } from './ink.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** A frame at `at` with its y along `y` and its z as near `z` as it can be. */
function frame(at, y, z) {
  const b = V.unit(y);
  const c = V.unit(V.sub(z, V.mul(b, V.dot(z, b))));
  return [...V.cross(b, c), 0, ...b, 0, ...c, 0, ...at, 1];
}

/**
 * The arm's own axes: the middle of its base is [0, 0, 0], y is away from what it is bolted to and x is towards the
 * other arm. `tip` is the place between the fingers, `aim` the way they point, `roll` the hand's turn about that,
 * and `swivel` how far the elbow is swung out of the picture about the line from shoulder to wrist. Seven joints
 * leave that one free, and the arms use it to keep clear of the words.
 */
export function solve({ tip, aim, roll = 0, swivel = 0 }, { shoulder: S, upper: A, fore: B, hand: L }) {
  const shoulder = [0, S, 0];
  const t = V.unit(aim);
  let wrist = V.sub(tip, V.mul(t, L));
  let d = V.sub(wrist, shoulder);
  const far = V.len(d);
  const l = clamp(far, 0.9, (A + B) * 0.988);
  d = V.unit(d);
  if (l !== far) wrist = V.add(shoulder, V.mul(d, l));
  const x = (A * A - B * B + l * l) / (2 * l);
  const h = Math.sqrt(Math.max(0, A * A - x * x));
  const e1 = V.unit([-d[1], d[0], 0]);
  const e2 = V.cross(d, e1);
  const side = V.add(V.mul(e1, Math.cos(swivel)), V.mul(e2, Math.sin(swivel)));
  const elbow = V.add(shoulder, V.add(V.mul(d, x), V.mul(side, h)));
  const u = V.unit(V.sub(elbow, shoulder));
  const f = V.unit(V.sub(wrist, elbow));
  const bend = V.cross(d, side); // the elbow's axis
  const flat = Math.hypot(u[0], u[2]);
  const yaw = Math.atan(-u[2] / (Math.abs(u[0]) < 1e-4 ? 1e-4 : u[0])) * smooth(flat, 0.08, 0.3);
  let pin = V.cross(f, t); // the wrist's axis
  if (pin[2] < 0) pin = V.mul(pin, -1);
  pin = V.unit(V.add(V.mul(pin, smooth(V.len(pin), 0.05, 0.35)), [0, 0, 0.02]));
  return { shoulder, elbow, wrist, tip: V.add(wrist, V.mul(t, L)), u, f, t, bend, yaw, pin, roll, short: far - l };
}

/** The drawing of a solved arm. `place` is where it is bolted, `gap` the opening of the hand. */
export function nodes(model, place, pose, gap, { off = 0, ground = null, warm = 0 } = {}) {
  const { shoulder, elbow, wrist, u, f, t, bend, yaw, pin, roll } = pose;
  const axis = [Math.sin(yaw), 0, Math.cos(yaw)];
  const ahead = frame([0, 0, 0], t, [0, 0, 1]);
  const hand = M.chain(frame(wrist, t, ahead.slice(8, 11)), M.turnY(roll));
  const put = (mesh, m, k, more) => ({ mesh, m: M.mul(place, m), off: off + k, ...more });
  const finger = M.move(gap / 2 + 0.01, 0, 0);
  return [
    put(model.base, M.one(), 0, { ground }),
    put(model.turret, M.turnY(yaw), 0, { ground }),
    put(model.upperA, frame(shoulder, u, axis), 0),
    put(model.upperB, frame(shoulder, u, bend), 0),
    put(model.foreA, frame(elbow, f, bend), 0),
    put(model.foreB, frame(elbow, f, pin), 0),
    put(model.wrist, frame(wrist, t, pin), 0),
    put(model.palm, hand, 0),
    put(model.finger, M.chain(hand, finger), 0, { warm }),
    put(model.finger, M.chain(hand, M.scale(-1, 1, 1), finger), 7, { warm }),
  ];
}
