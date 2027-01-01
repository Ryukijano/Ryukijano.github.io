/**
 * The cat, in ink. Side on, facing right, one unit to its shoulder, standing on y = 0
 * with y going up. A pose is a handful of points, so any two can be mixed, and the
 * legs work themselves out from where the paws are.
 */

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const at = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const turned = ([x, y], a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r];

/** hip, chest, how far the back arches, head, then the paws: near hind, far hind, near fore, far fore. */
const pose = (hip, chest, arch, head, paws, heel, tail, curl) => ({ hip, chest, arch, head, paws, heel, tail, curl });

/**
 * `heel` is how the hind foot lies: 1 is up on its toes, 0 flat on the ground. `tail` is where
 * the tail sets off, in radians, and `curl` how much each joint of it turns.
 */
export const POSES = {
  stand: pose([-0.6, 0.8], [0.42, 0.8], 0.02, [0.86, 1.2], [[-0.68, 0], [-0.52, 0], [0.48, 0], [0.34, 0]], 1, 2.5, -0.2),
  sit: pose([-0.36, 0.3], [0.1, 0.86], 0.1, [0.3, 1.38], [[0.04, 0], [0.12, 0], [0.3, 0], [0.2, 0]], 0, 3.5, 0.17),
  wash: pose([-0.36, 0.3], [0.08, 0.84], 0.13, [0.34, 1.2], [[0.04, 0], [0.12, 0], [0.5, 1.02], [0.2, 0]], 0, 3.5, 0.17),
  crouch: pose([-0.55, 0.5], [0.38, 0.34], 0.06, [0.8, 0.56], [[-0.42, 0], [-0.3, 0], [0.5, 0], [0.38, 0]], 0.35, 3.3, -0.06),
  /** Sitting where there is no room to sit up. */
  loaf: pose([-0.34, 0.36], [0.24, 0.42], 0.1, [0.5, 0.76], [[0.02, 0], [0.08, 0], [0.46, 0], [0.36, 0]], 0, 3.7, 0.24),
  sleep: pose([-0.26, 0.27], [0.2, 0.3], 0.14, [0.43, 0.26], [[0.1, 0], [0.16, 0], [0.5, 0], [0.42, 0]], 0, 3.9, 0.33),
  leap: pose([-0.62, 0.66], [0.44, 0.86], -0.03, [0.9, 1.1], [[-1.42, 0.28], [-1.3, 0.14], [1.26, 0.72], [1.16, 0.54]], 1.9, 3.1, 0.03),
  fall: pose([-0.5, 0.78], [0.4, 0.66], 0.1, [0.82, 0.82], [[-0.5, 0.16], [-0.34, 0.14], [0.66, 0.06], [0.54, 0.02]], 0.9, 2.1, -0.08),
  land: pose([-0.5, 0.66], [0.36, 0.42], 0.08, [0.78, 0.66], [[-0.34, 0.02], [-0.2, 0.02], [0.52, 0], [0.4, 0]], 0.7, 2.2, -0.14),
  /** Held by the scruff, and hanging from it. */
  held: pose([-0.12, 0.02], [0.02, 0.98], -0.06, [0.24, 1.34], [[0.02, -0.86], [-0.1, -0.78], [0.42, 0.42], [0.32, 0.36]], 1.3, 4.5, 0.16),
  bat: pose([-0.4, 0.34], [0.16, 0.9], 0.08, [0.42, 1.4], [[0.0, 0], [0.1, 0], [0.86, 1.26], [0.3, 0]], 0.1, 3.3, 0.14),
};

const blend = (a, b, t) =>
  Array.isArray(a) ? a.map((v, i) => blend(v, b[i], t)) : mix(a, b, t);
export const between = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, blend(a[k], b[k], t)]));

/** Two bones from `a` to `b`, and where the joint between them is. `way` is which side it bends to. */
function joint([ax, ay], b, one, two, way) {
  const d = Math.min(Math.hypot(b[0] - ax, b[1] - ay), one + two - 0.001) || 0.001;
  const along = Math.atan2(b[1] - ay, b[0] - ax);
  const c = Math.max(-1, Math.min(1, (one * one + d * d - two * two) / (2 * one * d)));
  return turned([ax, ay], along + way * Math.acos(c), one);
}

/** `look` is how the head is turned: `yaw` to the right, `pitch` up, `eye` how open, `pupil` how wide. */
/** With `halo` it is only the bare line round it, for what it stands in front of. */
export function drawCat(ctx, { hip, chest, arch, head, paws, heel }, tail, look, { ink, paper, seal, halo }) {
  /** A limb: round all the way along, thicker at one end than the other. */
  const limb = (points, radii) => {
    for (let i = 1; i < points.length; i += 1) {
      const [a, b] = [points[i - 1], points[i]];
      const [r, s] = [radii[i - 1], radii[i]];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.001;
      const way = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const lean = Math.acos(Math.max(-1, Math.min(1, (r - s) / d)));
      ctx.moveTo(...turned(a, way + lean, r));
      ctx.arc(...a, r, way + lean, way - lean + TAU);
      ctx.arc(...b, s, way - lean, way + lean);
      ctx.closePath();
    }
  };
  const fill = (colour, path) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    path();
    ctx.fill();
    if (!halo) return;
    ctx.strokeStyle = colour;
    ctx.lineWidth = halo;
    ctx.stroke();
  };
  /** Cuts a line round something, so that what lies over the body can be told from it. */
  const cut = (path, width) => {
    if (halo) return;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = width;
    ctx.beginPath();
    path();
    ctx.stroke();
    ctx.restore();
  };

  const mid = at(hip, chest, 0.5);
  const slope = Math.atan2(chest[1] - hip[1], chest[0] - hip[0]);
  const back = turned(mid, slope + Math.PI / 2, arch);

  const hind = (i) => {
    const paw = paws[i];
    const hock = turned(paw, Math.PI - heel * 1.32, 0.34);
    const knee = joint(hip, hock, 0.42, 0.44, 1);
    return () => {
      limb([hip, knee, hock, paw], [0.235, 0.135, 0.062, 0.058]);
      limb([paw, [paw[0] + 0.1, paw[1] + 0.012]], [0.06, 0.052]);
    };
  };
  const fore = (i) => {
    const paw = paws[i];
    const top = turned(chest, slope - 1.9, 0.06);
    const elbow = joint(top, paw, 0.4, 0.46, -1);
    if (paw[1] < 0.3) elbow[1] = Math.max(elbow[1], paw[1] + 0.1);
    return () => {
      limb([top, elbow, paw], [0.16, 0.1, 0.055]);
      limb([paw, [paw[0] + 0.075, paw[1] + 0.008]], [0.058, 0.05]);
    };
  };
  const lift = (path) => () => {
    ctx.save();
    ctx.translate(0, 0.055);
    path();
    ctx.restore();
  };

  fill(ink, lift(hind(1)));
  fill(ink, lift(fore(3)));
  fill(ink, () => limb(tail, tail.map((_, i) => 0.07 - (0.026 * i) / tail.length)));
  const neck = at(chest, head, 0.55);
  fill(ink, () => {
    // The body, as a row of rounds close enough to have one edge.
    const line = [hip, back, chest, neck, head];
    const thick = [0.27, 0.235, 0.26, 0.17, 0.16];
    for (let i = 0; i < line.length - 1; i += 1) {
      const [a, b, c, d] = [line[Math.max(0, i - 1)], line[i], line[i + 1], line[Math.min(line.length - 1, i + 2)]];
      for (let t = 0; t < 1; t += 1 / 12) {
        const spot = b.map((v, k) => v + (t * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * v - a[k] - 3 * c[k] + d[k])))) / 2);
        const r = mix(thick[i], thick[i + 1], t * t * (3 - 2 * t));
        ctx.moveTo(spot[0] + r, spot[1]);
        ctx.arc(...spot, r, 0, TAU);
      }
    }
  });
  cut(lift(hind(0)), 0.05);
  fill(ink, lift(hind(0)));
  cut(lift(fore(2)), 0.05);
  fill(ink, lift(fore(2)));
  // Give back the line where the thigh and the shoulder run into the body.
  fill(ink, () => {
    ctx.arc(...turned(hip, slope + 1.9, 0.07), 0.2, 0, TAU);
    ctx.moveTo(chest[0] + 0.2, chest[1]);
    ctx.arc(...turned(chest, slope + 1.2, 0.05), 0.2, 0, TAU);
  });

  // The collar goes across the neck.
  const way = Math.atan2(head[1] - chest[1], head[0] - chest[0]);
  const ring = at(chest, head, 0.5);
  ctx.lineCap = 'round';
  ctx.strokeStyle = seal;
  ctx.lineWidth = 0.075;
  ctx.beginPath();
  ctx.moveTo(...turned(ring, way + Math.PI / 2, 0.15));
  ctx.quadraticCurveTo(...turned(ring, way + Math.PI, 0.07), ...turned(ring, way - Math.PI / 2, 0.15));
  ctx.stroke();

  drawHead(ctx, head, look, ink, paper, limb, fill, cut);
}

/** The head is a round thing turned in space, so that it can look at anyone. */
function drawHead(ctx, head, { yaw, pitch, eye, pupil }, ink, paper, limb, fill, cut) {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  /** x to its left ear, y up, z out through the nose. Gives where that is on the page, and how near. */
  const turn = (x, y, z) => {
    const up = y * cp + z * sp;
    const out = z * cp - y * sp;
    return [head[0] + x * cy + out * sy, head[1] + up, out * cy - x * sy];
  };
  const skull = () => {
    ctx.ellipse(...head, 0.25, 0.222, 0, 0, TAU);
    const [x, y] = turn(0, -0.075, 0.15);
    ctx.moveTo(x + 0.13, y);
    ctx.ellipse(x, y, 0.13, 0.105, 0, 0, TAU);
  };
  const ear = (side) => {
    const [bx, by] = turn(0.135 * side, 0.1, 0);
    const [tx, ty] = turn(0.2 * side, 0.385, -0.02);
    const a = Math.atan2(ty - by, tx - bx) + Math.PI / 2;
    const [l, r] = [turned([bx, by], a, 0.115), turned([bx, by], a, -0.115)];
    ctx.moveTo(...l);
    ctx.quadraticCurveTo(...turned(at(l, [tx, ty], 0.6), a, 0.03), tx, ty);
    ctx.quadraticCurveTo(...turned(at(r, [tx, ty], 0.6), a, -0.03), ...r);
    ctx.closePath();
  };
  cut(skull, 0.045);
  for (const part of [skull, () => ear(1), () => ear(-1)]) fill(ink, part);
  ctx.lineCap = 'round';
  for (const side of [1, -1]) {
    const [x, y, near] = turn(0.108 * side, 0.03, 0.19);
    const wide = Math.max(0, Math.min(1, near / 0.16));
    if (wide > 0.1) {
      const [w, h] = [0.064 * (0.45 + 0.55 * wide), 0.056 * eye];
      if (eye < 0.15) {
        // Shut: one line, curved as a sleeping cat's is.
        ctx.strokeStyle = paper;
        ctx.lineWidth = 0.022;
        ctx.beginPath();
        ctx.moveTo(x - w, y + 0.008);
        ctx.quadraticCurveTo(x, y - 0.035, x + w, y + 0.008);
        ctx.stroke();
      } else {
        fill(paper, () => {
          ctx.moveTo(x - w, y - 0.012 * side * cy);
          ctx.quadraticCurveTo(x, y + h * 1.7, x + w, y + 0.012 * side * cy);
          ctx.quadraticCurveTo(x, y - h * 1.5, x - w, y - 0.012 * side * cy);
        });
        fill(ink, () => ctx.ellipse(x + sy * 0.008, y, mix(0.012, 0.036, pupil) * (0.5 + 0.5 * wide), Math.min(h * 0.82, 0.045), 0, 0, TAU));
      }
    }
  }
  const [nx, ny, out] = turn(0, -0.045, 0.27);
  if (out > 0.02) {
    fill(paper, () => {
      ctx.moveTo(nx - 0.02, ny + 0.012);
      ctx.lineTo(nx + 0.02, ny + 0.012);
      ctx.lineTo(nx, ny - 0.014);
    });
  }
}

/** Ten joints of tail from where the back ends, for a pose at rest. */
export const JOINTS = 11;
export function tailAt({ hip, chest, tail, curl }, sway = 0) {
  const slope = Math.atan2(chest[1] - hip[1], chest[0] - hip[0]);
  let spot = turned(hip, slope + Math.PI - 0.1, 0.2);
  let way = tail + sway * 0.3;
  const line = [spot];
  for (let i = 1; i < JOINTS; i += 1) {
    const [x, y] = spot;
    spot = turned(spot, way, 0.125);
    // Where it meets the ground it runs on along it, all but the tip.
    const floor = 0.05 + Math.max(0, i - 7) * 0.045 * (1 + sway * 0.6);
    if (spot[1] < floor) spot = [x + Math.sign(spot[0] - x) * Math.sqrt(Math.max(0, 0.125 ** 2 - (y - floor) ** 2)), floor];
    line.push(spot);
    way += curl + sway * 0.05 * i * 0.2;
  }
  return line;
}
