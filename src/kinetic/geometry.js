/**
 * The arithmetic the drawings share. Points are [x, y] pairs on a sheet 640
 * wide by 400 tall; times are in seconds. Nothing here touches a page, so the
 * same code runs in the browser, in Node and in Remotion.
 */

export const W = 640;
export const H = 400;

export const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

/** How far along, from 0 to 1, a move is at time `t`. */
export const move = (t, start, length) => ease(clamp((t - start) / length));

export const between = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

/** `f` sampled evenly from `from` to `to`, ends included. */
export const curve = (f, from, to, n = 80) => Array.from({ length: n + 1 }, (_, k) => f(lerp(from, to, k / n)));

export const ring = ([x, y], r, from = 0, to = 2 * Math.PI, n = 48) =>
  curve((a) => [x + r * Math.cos(a), y + r * Math.sin(a)], from, to, n);

/** The first fraction `p` of a line through `points`, by length. */
export function cut(points, p) {
  if (p >= 1) return points;
  if (p <= 0) return [];
  const steps = points.slice(1).map((b, k) => distance(points[k], b));
  let left = steps.reduce((sum, step) => sum + step, 0) * p;
  const out = [points[0]];
  for (let k = 0; k < steps.length; k += 1) {
    if (left <= steps[k]) {
      out.push(between(points[k], points[k + 1], steps[k] ? left / steps[k] : 0));
      return out;
    }
    left -= steps[k];
    out.push(points[k + 1]);
  }
  return out;
}

/** The point a fraction `p` of the way along the line. */
export const along = (points, p) => (p <= 0 ? points[0] : cut(points, p).at(-1));

/** Parallel strokes that shade a polygon: pairs of ends, `gap` apart. */
export function hatch(points, gap, angle = Math.PI / 4) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const turned = points.map(([x, y]) => [x * c + y * s, y * c - x * s]);
  const rows = turned.map(([, y]) => y);
  const strokes = [];
  for (let y = Math.ceil(Math.min(...rows) / gap) * gap; y < Math.max(...rows); y += gap) {
    const hits = [];
    turned.forEach(([ax, ay], k) => {
      const [bx, by] = turned[(k + 1) % turned.length];
      if (ay <= y !== by <= y) hits.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    });
    hits.sort((a, b) => a - b);
    for (let k = 0; k + 1 < hits.length; k += 2) {
      strokes.push([hits[k], hits[k + 1]].map((x) => [x * c - y * s, x * s + y * c]));
    }
  }
  return strokes;
}

/** Repeatable random numbers from 0 to 1: a figure must look the same twice. */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
