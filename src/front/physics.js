/**
 * Rigid boxes in the plane of the picture: { x, y, a } is the middle and the turn, { vx, vy, w } how fast they change,
 * { hw, hh } half the width and the height. Contacts are found by separating axes and solved with sequential impulses.
 */
const G = 30;
const SUB = 1 / 240;
/** How many even steps of about that length a picture's time makes, and how long each is. With a remainder kept for the next picture, things would shiver. */
const even = (dt) => { const t = Math.min(dt, 0.05); const n = Math.max(1, Math.round(t / SUB)); return [n, t / n]; };
const ROUNDS = 10;

export function makeBody({ w, h, x = 0, y = 0, mass = w * h }) {
  return { hw: w / 2, hh: h / 2, x, y, a: 0, vx: 0, vy: 0, w: 0, im: 1 / mass, ii: 12 / (mass * (w * w + h * h)), still: 0, asleep: true, mode: 'home', floor: 0 };
}
const fixed = (x0, x1, y0, y1) => ({ hw: (x1 - x0) / 2, hh: (y1 - y0) / 2, x: (x0 + x1) / 2, y: (y0 + y1) / 2, a: 0, vx: 0, vy: 0, w: 0, im: 0, ii: 0 });
/** What is `soft` lets a thing through that has hung about for six seconds, so that nothing stays jammed between two of them. */
export const wall = (x0, x1, y0, y1, soft = false) => ({ ...fixed(x0, x1, y0, y1), soft });

/** The corners of a box, anticlockwise from the lower left. */
export function corners(b) {
  const [c, s] = [Math.cos(b.a), Math.sin(b.a)];
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [b.x + c * i * b.hw - s * j * b.hh, b.y + s * i * b.hw + c * j * b.hh]);
}
export const top = (b) => Math.max(...corners(b).map((p) => p[1]));
export const inside = (b, x, y, more = 0) => {
  const [c, s] = [Math.cos(b.a), Math.sin(b.a)];
  const [dx, dy] = [x - b.x, y - b.y];
  return Math.abs(c * dx + s * dy) <= b.hw + more && Math.abs(-s * dx + c * dy) <= b.hh + more;
};

/** Where two boxes touch: a normal from p to q and up to two points with their depths, or null. */
function touch(p, q) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  if (dx * dx + dy * dy > (Math.hypot(p.hw, p.hh) + Math.hypot(q.hw, q.hh)) ** 2) return null;
  const axes = [[p, Math.cos(p.a), Math.sin(p.a), p.hw], [p, -Math.sin(p.a), Math.cos(p.a), p.hh], [q, Math.cos(q.a), Math.sin(q.a), q.hw], [q, -Math.sin(q.a), Math.cos(q.a), q.hh]];
  let best = null;
  for (const [of, nx, ny, half] of axes) {
    const other = of === p ? q : p;
    const d = (other.x - of.x) * nx + (other.y - of.y) * ny;
    const reach = other.hw * Math.abs(Math.cos(other.a) * nx + Math.sin(other.a) * ny) + other.hh * Math.abs(-Math.sin(other.a) * nx + Math.cos(other.a) * ny);
    const gap = Math.abs(d) - half - reach;
    if (gap > 0) return null;
    // A little in favour of the earlier axis, so that the choice doesn't flicker.
    if (!best || gap > best.gap + 0.002) best = { gap, of, other, nx: d < 0 ? -nx : nx, ny: d < 0 ? -ny : ny, half };
  }
  const { of, other, nx, ny, half } = best;
  // The side of the other box that faces back along the normal, cut to the width of this one.
  const pts = corners(other);
  let side = 0;
  let least = Infinity;
  for (let j = 0; j < 4; j += 1) {
    const [a, b] = [pts[j], pts[(j + 1) % 4]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = ((b[1] - a[1]) * nx - (b[0] - a[0]) * ny) / l;
    if (k < least) [least, side] = [k, j];
  }
  let [a, b] = [pts[side], pts[(side + 1) % 4]];
  const [tx, ty] = [-ny, nx];
  const wide = Math.abs(nx * Math.cos(of.a) + ny * Math.sin(of.a)) > 0.7 ? of.hh : of.hw;
  for (const s of [-1, 1]) {
    const far = (pt) => s * ((pt[0] - of.x) * tx + (pt[1] - of.y) * ty) - wide;
    const [fa, fb] = [far(a), far(b)];
    if (fa > 0 && fb > 0) return null;
    if (fa > 0) a = [a[0] + ((b[0] - a[0]) * fa) / (fa - fb), a[1] + ((b[1] - a[1]) * fa) / (fa - fb)];
    else if (fb > 0) b = [b[0] + ((a[0] - b[0]) * fb) / (fb - fa), b[1] + ((a[1] - b[1]) * fb) / (fb - fa)];
  }
  const points = [a, b].map(([x, y]) => ({ x, y, depth: half - ((x - of.x) * nx + (y - of.y) * ny) })).filter((c) => c.depth > -0.004);
  if (!points.length) return null;
  const s = of === p ? 1 : -1;
  return { p, q, nx: nx * s, ny: ny * s, points };
}

export function makeWorld(bodies) {
  const world = { bodies, walls: [], pull: null, hit: 0 };
  const floors = new Map();
  const floor = (y) => { if (!floors.has(y)) floors.set(y, fixed(-60, 60, y - 20, y)); return floors.get(y); };

  function once(h) {
    const loose = bodies.filter((b) => b.mode === 'free' || b.mode === 'drag');
    const solid = bodies.filter((b) => b.mode !== 'held' && b.mode !== 'parked');
    for (const b of loose) {
      b.vy -= G * h;
      const k = b.mode === 'drag' ? 0.985 : 0.9985;
      b.vx *= k > 0.99 ? 0.9997 : k;
      b.w *= k;
    }
    const found = [];
    loose.forEach((b) => {
      [floor(b.floor), ...world.walls].forEach((s) => { if (s.soft && b.loose > 6) return; const c = touch(s, b); if (c) found.push(c); });
      solid.forEach((o) => {
        if (o === b || o.floor !== b.floor) return;
        if ((o.mode === 'free' || o.mode === 'drag') && bodies.indexOf(o) < bodies.indexOf(b)) return;
        const c = touch(o, b);
        if (!c) return;
        if (o.mode === 'home') { if (Math.hypot(b.vx - o.vx, b.vy - o.vy) > 0.6 || c.points.some((t) => t.depth > 0.02)) Object.assign(o, { mode: 'free', still: 0 }); }
        found.push(c);
      });
    });
    found.forEach((c) => {
      const { p, q, nx, ny } = c;
      const [pi, qi] = [p.mode === 'home' ? [0, 0] : [p.im, p.ii], q.mode === 'home' ? [0, 0] : [q.im, q.ii]];
      Object.assign(c, { pm: pi[0], pi: pi[1], qm: qi[0], qi: qi[1] });
      c.points.forEach((t) => {
        Object.assign(t, { px: t.x - p.x, py: t.y - p.y, qx: t.x - q.x, qy: t.y - q.y, n: 0, f: 0 });
        const mass = (ax, ay) => 1 / (c.pm + c.qm + c.pi * (t.px * ay - t.py * ax) ** 2 + c.qi * (t.qx * ay - t.qy * ax) ** 2);
        t.mn = mass(nx, ny);
        t.mt = mass(-ny, nx);
        const v = (q.vx - q.w * t.qy - p.vx + p.w * t.py) * nx + (q.vy + q.w * t.qx - p.vy - p.w * t.px) * ny;
        if (-v > world.hit) world.hit = -v;
        t.want = (v < -1.2 ? -0.26 * v : 0) + Math.min(3, (0.16 / h) * Math.max(0, t.depth - 0.004));
      });
    });
    const push = (c, t, x, y) => {
      c.p.vx -= x * c.pm; c.p.vy -= y * c.pm; c.p.w -= (t.px * y - t.py * x) * c.pi;
      c.q.vx += x * c.qm; c.q.vy += y * c.qm; c.q.w += (t.qx * y - t.qy * x) * c.qi;
    };
    const pull = world.pull;
    let pulled = [0, 0];
    for (let r = 0; r < ROUNDS; r += 1) {
      if (pull) {
        // A soft thread from the hand to the place it took hold of.
        const b = pull.body;
        const [c, s] = [Math.cos(b.a), Math.sin(b.a)];
        const [rx, ry] = [c * pull.at[0] - s * pull.at[1], s * pull.at[0] + c * pull.at[1]];
        const [mass, om] = [1 / b.im, 2 * Math.PI * 7];
        const [d, k] = [2 * mass * 0.9 * om, mass * om * om];
        const soft = 1 / (h * (d + h * k));
        const beta = h * k * soft;
        const [m11, m12, m22] = [b.im + b.ii * ry * ry + soft, -b.ii * rx * ry, b.im + b.ii * rx * rx + soft];
        const det = 1 / (m11 * m22 - m12 * m12);
        const ex = -(b.vx - b.w * ry + beta * (b.x + rx - pull.x) + soft * pulled[0]);
        const ey = -(b.vy + b.w * rx + beta * (b.y + ry - pull.y) + soft * pulled[1]);
        let [ix, iy] = [det * (m22 * ex - m12 * ey), det * (m11 * ey - m12 * ex)];
        const [sx, sy] = [pulled[0] + ix, pulled[1] + iy];
        const most = mass * 520 * h;
        const l = Math.hypot(sx, sy);
        const cut = l > most ? most / l : 1;
        [ix, iy] = [sx * cut - pulled[0], sy * cut - pulled[1]];
        pulled = [sx * cut, sy * cut];
        b.vx += ix * b.im; b.vy += iy * b.im; b.w += (rx * iy - ry * ix) * b.ii;
      }
      for (const c of found) {
        const { p, q, nx, ny } = c;
        for (const t of c.points) {
          const vx = q.vx - q.w * t.qy - p.vx + p.w * t.py;
          const vy = q.vy + q.w * t.qx - p.vy - p.w * t.px;
          const f = Math.max(-0.5 * t.n, Math.min(0.5 * t.n, t.f - (-ny * vx + nx * vy) * t.mt));
          push(c, t, -ny * (f - t.f), nx * (f - t.f));
          t.f = f;
          const ux = q.vx - q.w * t.qy - p.vx + p.w * t.py;
          const uy = q.vy + q.w * t.qx - p.vy - p.w * t.px;
          const n = Math.max(0, t.n + (t.want - (ux * nx + uy * ny)) * t.mn);
          push(c, t, nx * (n - t.n), ny * (n - t.n));
          t.n = n;
        }
      }
    }
    for (const b of loose) {
      const v = Math.hypot(b.vx, b.vy);
      if (v > 26) { b.vx *= 26 / v; b.vy *= 26 / v; }
      b.w = Math.max(-16, Math.min(16, b.w));
      b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
      // Nothing may be pressed through the table.
      const sunk = b.floor - 0.03 - b.y + b.hw * Math.abs(Math.sin(b.a)) + b.hh * Math.abs(Math.cos(b.a));
      if (sunk > 0) b.y += sunk * 0.3;
      if (b.mode === 'free') {
        b.loose = (b.loose ?? 0) + h;
        const slow = b.loose > 3 ? 0.7 : 0.18; // what only creeps is let be
        b.still = v < slow && Math.abs(b.w) < slow ? b.still + h : 0;
        if (b.still > 0.28) Object.assign(b, { mode: 'rest', vx: 0, vy: 0, w: 0, loose: 0 });
      }
    }
  }

  /** Moves the world on by `dt` seconds. True while anything moves. */
  world.step = (dt) => {
    world.hit = 0;
    // What rests is woken by what touches it: simplest is to let everything that has left its place take part.
    if (bodies.some((b) => b.mode === 'free' || b.mode === 'drag')) bodies.forEach((b) => { if (b.mode === 'rest') b.mode = 'free'; });
    const [n, h] = even(dt);
    for (let k = 0; k < n; k += 1) once(h);
    return bodies.some((b) => b.mode === 'free' || b.mode === 'drag');
  };
  return world;
}

/** Hanging balls that knock one another: `t` the angle and `w` the speed of each, in a frame that turns and is pushed about. */
export function makeCradle({ balls, long }) {
  const t = new Array(balls).fill(0);
  const w = new Array(balls).fill(0);
  return {
    t, w,
    step(dt, tilt = 0, push = 0) {
      const [n, h] = even(dt);
      for (let k = 0; k < n; k += 1) {
        for (let j = 0; j < balls; j += 1) {
          w[j] += (-(G / long) * Math.sin(t[j] + tilt) - (push / long) * Math.cos(t[j]) - 0.75 * w[j]) * h;
          t[j] += w[j] * h;
          if (Math.abs(t[j]) > 1.9) { t[j] = Math.sign(t[j]) * 1.9; w[j] *= -0.3; }
        }
        for (let r = 0; r < balls; r += 1) {
          for (let j = 0; j < balls - 1; j += 1) {
            const over = t[j] - t[j + 1];
            if (over <= 0) continue;
            if (w[j] > w[j + 1]) {
              const [a, b] = [w[j], w[j + 1]];
              [w[j], w[j + 1]] = [b * 0.985 + a * 0.015, a * 0.985 + b * 0.015];
            }
            t[j] -= over / 2;
            t[j + 1] += over / 2;
          }
        }
      }
      return t.some((a, j) => Math.abs(a + tilt) > 0.01 || Math.abs(w[j]) > 0.05);
    },
  };
}
