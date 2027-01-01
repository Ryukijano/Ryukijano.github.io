/** More shapes for the drawing engine: cast housings, gears, bearings, screws and hoses. Metres. */
import { M, V, box, cable, plate, turned as lathe } from './ink.js';

export const Q = Math.PI / 2;
export const X = M.turnZ(-Q); // lays a part that stands along y along x
export const Z = M.turnX(Q); // and this one along z
export const at = (x, y, z, ...more) => M.chain(M.move(x, y, z), ...more);
/** The same parts somewhere else. */
export const put = (m, parts) => parts.map((p) => ({ ...p, m: p.m ? M.mul(m, p.m) : m }));

/** A turned part with as many sides as its size needs to look round, and no more: 60 for a hand's width, 10 for a screw. */
export const turned = (line, n = Math.max(8, Math.round(137 * Math.sqrt(Math.max(...line.map(([r]) => r))))), crease) => lathe(line, n, crease);

/** A plain sharp-edged block, for the many small ones. */
export function brick(w, h, d) {
  const o = { p: [], n: [], i: [] };
  const half = [w / 2, h / 2, d / 2];
  for (let a = 0; a < 3; a += 1) for (const s of [1, -1]) {
    const [u, v] = s > 0 ? [(a + 1) % 3, (a + 2) % 3] : [(a + 2) % 3, (a + 1) % 3];
    const q = o.p.length / 3;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = [0, 0, 0];
      [p[a], p[u], p[v]] = [s * half[a], x * half[u], y * half[v]];
      o.p.push(...p);
      o.n.push(...[0, 1, 2].map((e) => (e === a ? s : 0)));
    }
    o.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  return o;
}
/** A short round thing along y with chamfered rims. */
export const puck = (r, h, b = 0.002, n) => turned([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r, h / 2 - b], [r - b, h / 2], [0, h / 2]], n);
/** The same with a hole through it. */
export const tube = (R, r, h, n, b = 0.0015) => turned([[r, h / 2], [r, -h / 2], [R - b, -h / 2], [R, -h / 2 + b], [R, h / 2 - b], [R - b, h / 2], [r, h / 2]], n);

/** A cap screw standing on y = 0 along y. */
export const screw = (r = 0.0042, tone = 0) => [
  { g: turned(r > 0.0034 ? [[r, 0], [r, r * 0.8], [r * 0.8, r], [0, r]] : [[r, 0], [r, r], [0, r]], r > 0.003 ? 10 : 8), tone, fine: true },
  { g: turned([[r * 0.48, r + 0.0004], [0, r + 0.0004]], 6), tone: 2, fine: true },
];
/** `n` of something in a circle of radius `R` round y. */
export const around = (n, R, parts, from = 0) => [...Array(n).keys()].flatMap((j) => put(M.chain(M.turnY(from + (j / n) * 2 * Math.PI), M.move(R, 0, 0)), parts));

const mixed = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
/**
 * A cast housing through rounded rectangles [{ y, w, d, r, x, z }] from the bottom up. Returns its grid of points, of
 * which `skin` and `lid` make parts, so a seam in the casting is where two parts meet. The columns run round from the +x
 * side by the front (+z), the middle of which is column `mid`; `k` steps a corner, and `flat` more on every side between two.
 */
export function loft(list, { k = 6, m = 4, flat = 0 } = {}) {
  const s = (j) => list[Math.max(0, Math.min(list.length - 1, j))];
  const get = (o, key) => o[key] ?? 0;
  const rows = [];
  for (let j = 0; j < list.length - 1; j += 1) {
    for (let e = 0; e < m; e += 1) rows.push(Object.fromEntries(['y', 'w', 'd', 'r', 'x', 'z'].map((key) => [key, mixed(get(s(j - 1), key), get(s(j), key), get(s(j + 1), key), get(s(j + 2), key), e / m)])));
  }
  rows.push({ x: 0, z: 0, ...list.at(-1) });
  const points = rows.map(({ y, w, d, r, x, z }) => {
    const c = Math.min(r, w / 2, d / 2);
    const ends = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b], q) =>
      [...Array(k + 1).keys()].map((e) => {
        const t = (q + e / k) * Q;
        return [x + a * (w / 2 - c) + c * Math.cos(t), y, z + b * (d / 2 - c) + c * Math.sin(t)];
      }),
    );
    return ends.flatMap((corner, q) => [...corner, ...[...Array(flat).keys()].map((e) => V.mix(corner[k], ends[(q + 1) % 4][0], (e + 1) / (flat + 1)))]);
  });
  const cols = points[0].length;
  const normals = points.map((row, i) =>
    row.map((_, j) => {
      const du = V.sub(row[(j + 1) % cols], row[(j + cols - 1) % cols]);
      const dv = V.sub(points[Math.min(i + 1, points.length - 1)][j], points[Math.max(i - 1, 0)][j]);
      return V.unit(V.cross(dv, du));
    }),
  );
  return { points, normals, cols, rows: points.length - 1, mid: k + (flat + 1) / 2 };
}
const wrap = (j, n) => ((j % n) + n) % n;
/** Part of a housing's surface, `off` out from it. */
export function skin({ points, normals, cols, rows }, i0 = 0, i1 = rows, j0 = 0, j1 = cols, off = 0) {
  const o = { p: [], n: [], i: [] };
  for (let i = i0; i <= i1; i += 1) for (let j = j0; j <= j1; j += 1) {
    const n = normals[i][wrap(j, cols)];
    o.p.push(...V.add(points[i][wrap(j, cols)], V.mul(n, off)));
    o.n.push(...n);
  }
  const w = j1 - j0 + 1;
  for (let i = 0; i < i1 - i0; i += 1) for (let j = 0; j < w - 1; j += 1) {
    const q = i * w + j;
    o.i.push(q, q + w, q + 1, q + w, q + w + 1, q + 1);
  }
  return o;
}
/** The strip that closes a panel's edge: `edge` is its corners in turn as [point, normal], from `off` out down to `to`. */
function hem(o, edge, off, to = 0) {
  edge.forEach((a, e) => {
    const b = edge[(e + 1) % edge.length];
    const [p, q, r, s] = [[a, to], [b, to], [b, off], [a, off]].map(([c, d]) => V.add(c[0], V.mul(c[1], d)));
    const n = V.unit(V.cross(V.sub(s, p), V.sub(q, p)));
    const k = o.p.length / 3;
    [p, q, r, s].forEach((v) => { o.p.push(...v); o.n.push(...n); });
    o.i.push(k, k + 2, k + 1, k, k + 3, k + 2);
  });
  return o;
}
/**
 * A panel with round corners laid on a housing: from height y0, where it reaches `a` to either side of column `mid` along
 * the surface, to y1, where it reaches `b`. It stands `off` out.
 */
export function panel(g, y0, y1, a, b, r, off, mid = g.mid, k = 4, cols = 12) {
  const half = [...Array(k + 1).keys()].map((e) => [r * (1 - Math.cos((e / k) * Q)), r * (1 - Math.sin((e / k) * Q))]);
  const rows = [...half.map(([y, in_]) => [y0 + y, in_]), ...[1, 2, 3].map((e) => [y0 + r + ((y1 - y0 - 2 * r) * e) / 4, 0]), ...half.reverse().map(([y, in_]) => [y1 - y, in_])];
  const grid = rows.map(([y, in_]) => [...Array(cols + 1).keys()].map((c) => spot(g, (a + ((b - a) * (y - y0)) / (y1 - y0) - in_) * (1 - (2 * c) / cols), y, mid)));
  const o = { p: [], n: [], i: [] };
  grid.forEach((row, i) => row.forEach(([p, n], j) => {
    o.p.push(...V.add(p, V.mul(n, off)));
    o.n.push(...n);
    const q = i * (cols + 1) + j;
    if (i && j) o.i.push(q - cols - 2, q - 1, q - cols - 1, q - 1, q, q - cols - 1);
  }));
  const last = rows.length - 1;
  return hem(o, [...grid[0].slice(0, -1), ...grid.slice(0, -1).map((row) => row[cols]), ...grid[last].slice(1).reverse(), ...grid.slice(1).reverse().map((row) => row[0])], off);
}
/** The flat end of a housing. */
export function lid({ points, cols }, i, up = true) {
  const o = { p: [], n: [], i: [] };
  points[i].forEach((p) => { o.p.push(...p); o.n.push(0, up ? 1 : -1, 0); });
  for (let j = 1; j < cols - 1; j += 1) o.i.push(...(up ? [0, j + 1, j] : [0, j, j + 1]));
  return o;
}
/** The point and the way out of a housing's surface `x` metres to the right of column `mid` and at height `y`. */
function spot({ points, normals, cols, rows }, x, y, mid) {
  let i = 0;
  while (i < rows - 1 && points[i + 1][0][1] < y) i += 1;
  const f = (y - points[i][0][1]) / (points[i + 1][0][1] - points[i][0][1]);
  const look = (g, c) => { const j = Math.floor(c); const [p, q] = [i, i + 1].map((u) => V.mix(g[u][wrap(j, cols)], g[u][wrap(j + 1, cols)], c - j)); return V.mix(p, q, f); };
  let c = mid;
  for (let left = Math.abs(x); left > 1e-9;) {
    const next = x > 0 ? Math.ceil(c) - 1 : Math.floor(c) + 1;
    const d = V.len(V.sub(look(points, next), look(points, c)));
    c += (next - c) * Math.min(1, left / d);
    left -= d;
  }
  return [look(points, c), V.unit(look(normals, c))];
}
/** Where a part sits on a housing: standing on the surface with its y axis outwards, `off` out. */
export function on(g, x, y, off = 0, mid = g.mid) {
  const [p, n] = spot(g, x, y, mid);
  return M.frame(V.add(p, V.mul(n, off)), n, Math.abs(n[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0]);
}

/** A flat ring between two outlines given as radius by angle. Along y. */
function band(count, outer, inner, h) {
  const o = { p: [], n: [], i: [] };
  const pt = (f, j) => { const t = (j / count) * 2 * Math.PI; const r = f(j % count); return [r * Math.cos(t), r * Math.sin(t)]; };
  for (const up of [1, -1]) {
    const q = o.p.length / 3;
    for (let j = 0; j <= count; j += 1) for (const f of [outer, inner]) { const [x, z] = pt(f, j); o.p.push(x, (up * h) / 2, z); o.n.push(0, up, 0); }
    for (let j = 0; j < count; j += 1) { const a = q + j * 2; o.i.push(...(up > 0 ? [a, a + 1, a + 2, a + 1, a + 3, a + 2] : [a, a + 2, a + 1, a + 1, a + 2, a + 3])); }
  }
  [[outer, 1], [inner, -1]].forEach(([f, out]) => {
    for (let j = 0; j < count; j += 1) {
      const [a, b] = [pt(f, j), pt(f, j + 1)];
      const n = V.unit([(b[1] - a[1]) * out, 0, -(b[0] - a[0]) * out]);
      const q = o.p.length / 3;
      o.p.push(a[0], -h / 2, a[1], a[0], h / 2, a[1], b[0], -h / 2, b[1], b[0], h / 2, b[1]);
      o.n.push(...n, ...n, ...n, ...n);
      o.i.push(...(out > 0 ? [q, q + 1, q + 2, q + 1, q + 3, q + 2] : [q, q + 2, q + 1, q + 1, q + 2, q + 3]));
    }
  });
  return o;
}
const tooth = (r, deep) => (j) => r + [-deep, 0, 0, -deep][j % 4];
/** A gear along y: `teeth` teeth reaching out to r, with a bore. */
export const gear = (teeth, r, h, deep = 0.0022, bore = r * 0.3) => band(teeth * 4, tooth(r, deep), () => bore, h);
/** A ring with its teeth inside. */
export const ringGear = (teeth, r, R, h, deep = 0.0022) => band(teeth * 4, () => R, tooth(r + deep, deep), h);

/** Points on a curve from a to b that leaves along `da` and arrives along `db`. */
export const curve = (a, da, b, db, n = 20) => [...Array(n + 1).keys()].map((j) => {
  const t = j / n;
  const u = 1 - t;
  return a.map((v, k) => u ** 3 * v + 3 * u * u * t * (v + da[k]) + 3 * u * t * t * (b[k] + db[k]) + t ** 3 * b[k]);
});
export const wire = (points, r, n = 8) => cable(points, r, n, 1);
/** A wound coil along y. */
export const coil = (R, r, h, turns, n = 6, k = 14) => wire([...Array(Math.round(turns * k) + 1).keys()].map((j) => [R * Math.cos((j / k) * 4 * Q), -h / 2 + (h * j) / (turns * k), R * Math.sin((j / k) * 4 * Q)]), r, n);
/** A straight thin stick between two points. */
export function stick(a, b, r, n = 4) {
  const d = V.sub(b, a);
  return { g: turned([[r, 0], [r, V.len(d)]], n), m: M.frame(a, d) };
}

/** A hose whose ends move. `set` bends it between two places, leaving each the way it is told; if neither has moved it lets it be. */
export function hose(ink, r, n = 18, sides = 8, tone = 6) {
  const mesh = ink.solid([{ g: wire([...Array(n + 1).keys()].map((j) => [0, j * 0.01, 0]), r, sides), tone }], { moving: true });
  mesh.wide = 0.3;
  const was = new Float64Array(12).fill(9);
  const turns = [...Array(sides).keys()].map((s) => [Math.cos((s / sides) * 4 * Q), Math.sin((s / sides) * 4 * Q)]);
  const [p, d] = [new Float64Array(3), new Float64Array(3)];
  // Plain numbers and no small arrays: this runs for every hose in every frame.
  function set(a, da, b, db) {
    let far = 0;
    for (let k = 0; k < 12; k += 1) {
      const v = (k < 3 ? a : k < 6 ? da : k < 9 ? b : db)[k % 3];
      far = Math.max(far, Math.abs(v - was[k]));
    }
    if (far < 5e-5) return;
    for (let k = 0; k < 3; k += 1) { was[k] = a[k]; was[k + 3] = da[k]; was[k + 6] = b[k]; was[k + 9] = db[k]; }
    let [sx, sy, sz, long, v] = [0.31, 0.2, 0.93, 0, 0];
    for (let j = 0; j <= n; j += 1) {
      const t = j / n;
      const u = 1 - t;
      let step = 0;
      for (let k = 0; k < 3; k += 1) {
        const at = u * u * (u * a[k] + 3 * t * (a[k] + da[k])) + t * t * (3 * u * (b[k] + db[k]) + t * b[k]);
        step += (at - p[k]) ** 2;
        p[k] = at;
        d[k] = u * u * da[k] + 2 * u * t * (b[k] + db[k] - a[k] - da[k]) - t * t * db[k];
      }
      if (j) long += Math.sqrt(step);
      const l = Math.hypot(d[0], d[1], d[2]) || 1;
      const [x, y, z] = [d[0] / l, d[1] / l, d[2] / l];
      const along = sx * x + sy * y + sz * z;
      sx -= x * along; sy -= y * along; sz -= z * along;
      const m = Math.hypot(sx, sy, sz);
      sx /= m; sy /= m; sz /= m;
      for (let s = 0; s < sides; s += 1) {
        const c = turns[s][0];
        const e = turns[s][1];
        const nx = sx * c + (y * sz - z * sy) * e;
        const ny = sy * c + (z * sx - x * sz) * e;
        const nz = sz * c + (x * sy - y * sx) * e;
        const o = mesh.data;
        o[v] = p[0] + nx * r; o[v + 1] = p[1] + ny * r; o[v + 2] = p[2] + nz * r;
        o[v + 3] = nx; o[v + 4] = ny; o[v + 5] = nz;
        o[v + 8] = long;
        v += 9;
      }
    }
    ink.again(mesh);
  }
  return { mesh, m: M.one(), set };
}

export { M, V, box, cable, plate };
