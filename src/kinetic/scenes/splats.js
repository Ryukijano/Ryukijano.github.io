import { box, clamp, curve, lerp, move, random } from '../geometry.js';
import { catFrom, paintCat, tailAt } from '../cat.js';

/**
 * Gaussian splatting, with a cat. Four flat pictures give up their ink as soft
 * blobs, and each blob has a place, a size and a direction in space. Drawn from
 * the farthest to the nearest they make one cat, seen from wherever we stand.
 * The places are not a model's guess: the cat's outlines from the front and the
 * side are filled out into a solid, and the blobs are laid over its skin.
 */
const less = (a, b) => a.map((v, k) => v - b[k]);
const plus = (a, b) => a.map((v, k) => v + b[k]);
const dot = (a, b) => a.reduce((sum, v, k) => sum + v * b[k], 0);
const size = (a) => Math.hypot(...a);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The left and right edges of an outline at one height. */
const reach = (outline, y) => {
  const hits = outline.flatMap(([ax, ay], k) => {
    const [bx, by] = outline[(k + 1) % outline.length];
    return ay <= y !== by <= y ? [ax + ((y - ay) / (by - ay)) * (bx - ax)] : [];
  });
  return [Math.min(...hits), Math.max(...hits)];
};
const [FRONT, SIDE] = [catFrom(0).body, catFrom(3).body];

/** The trunk at one height: the ellipse that touches both outlines. */
const slice = (y) => {
  const [[, wide], [back, front]] = [reach(FRONT, y), reach(SIDE, y)];
  // Low down the legs and haunches stand clear of it.
  const [w, end] = y < 3.6 ? [Math.min(1.75, wide), lerp(1, front, clamp((y - 1.2) / 2.4))] : [wide, front];
  return [w, (back + end) / 2, (end - back) / 2];
};
const [HEAD, ROUND] = [[0, 7.45, 0.95], [2.14, 1.42, 1.56]];

// Skins: a point for every height `h` from 0 to 1 and every angle `a` round.
const trunk = (h, a) => {
  const y = 0.1 + 6.1 * h;
  const [w, c, d] = slice(y);
  return [w * Math.cos(a), y, c + d * Math.sin(a)];
};
const egg = (middle, [rx, ry, rz]) => (h, a) => {
  const r = Math.sin(Math.PI * h);
  return plus(middle, [rx * r * Math.cos(a), -ry * Math.cos(Math.PI * h), rz * r * Math.sin(a)]);
};
const cone = (from, to, [rx, rz], end) => (h, a) => {
  const r = lerp(1, end, h);
  return plus(from.map((v, k) => lerp(v, to[k], h)), [rx * r * Math.cos(a), 0, rz * r * Math.sin(a)]);
};
const pair = (make) => [make(1), make(-1)];

function blobs() {
  const next = random(5);
  const all = [];
  const add = (at, out, r, more) => all.push({ at, out, r: [r, r], ink: 'ink', dark: 0, near: 0, luck: next(), ...more });

  /** Rows of blobs round a skin, the rows as far apart as the blobs in them. */
  const cover = (skin, gap, r, taper = 0) => {
    for (let h = 0.02; h < 1;) {
      const row = curve((a) => skin(h, a), 0, 2 * Math.PI, 12);
      const middle = row.slice(1).reduce(plus).map((v) => v / 12);
      const count = Math.max(1, Math.round(row.slice(1).reduce((sum, p, k) => sum + size(less(p, row[k])), 0) / gap));
      const from = 7 * next();
      for (let k = 0; k < count; k += 1) {
        const a = from + (2 * Math.PI * (k + 0.5 * next())) / count;
        const at = skin(h, a);
        const normal = cross(less(skin(h + 0.004, a), at), less(skin(h, a + 0.02), at));
        const away = Math.sign(dot(normal, less(at, middle))) / (size(normal) || 1);
        add(at, normal.map((v) => v * away), r * lerp(0.8, 1.25, next()) * (1 - taper * h), { dark: 0.2 * (next() - 0.5) });
      }
      h += (gap * 0.004 * 6) / curve((a) => size(less(skin(h + 0.004, a), skin(h, a))), 0, 5, 5).reduce((a, b) => a + b);
    }
  };
  cover(trunk, 0.54, 0.8);
  cover(egg(HEAD, ROUND), 0.54, 0.8);
  cover(egg([0, 6.94, 1.98], [0.92, 0.62, 0.82]), 0.42, 0.56);
  for (const skin of pair((d) => egg([1.6 * d, 1.55, -0.35], [0.95, 1.55, 1.8]))) cover(skin, 0.54, 0.8);
  for (const skin of pair((d) => cone([0.62 * d, 0.3, 1.5], [0.7 * d, 3.7, 1.35], [0.5, 0.55], 0.9))) cover(skin, 0.54, 0.8);
  for (const skin of pair((d) => egg([0.62 * d, 0.34, 2.15], [0.5, 0.36, 0.66]))) cover(skin, 0.42, 0.54);
  for (const skin of pair((d) => egg([1.75 * d, 0.32, 1.05], [0.42, 0.34, 0.75]))) cover(skin, 0.42, 0.54);
  for (const d of [1, -1]) {
    const [low, tip] = [[1.3 * d, 8.1, 0.75], [1.68 * d, 10.05, 0.62]];
    cover(cone(low, tip, [0.86, 0.45], 0.14), 0.25, 0.54, 0.45);
    // The fur is thin near the tip, so there is something behind it.
    for (const h of [0.55, 0.68, 0.8, 0.9]) add(low.map((v, k) => lerp(v, tip[k], h)), null, lerp(0.86, 0.12, h), { near: -0.3, dark: -0.25 });
  }
  tailAt().forEach((at, k) => k % 2 || add(at, null, 0.7, { dark: 0.14 * (next() - 0.5) }));

  // The collar and its bell, held a little nearer so that no fur covers them.
  const [w, c, d] = slice(5.8);
  curve((a) => add([1.04 * w * Math.cos(a), 5.86 - 0.14 * Math.sin(a), c + 1.04 * d * Math.sin(a)], [Math.cos(a), 0, Math.sin(a)], 0.44, { ink: 'seal', near: 0.5 }), 0, 2 * Math.PI, 34);
  for (const r of [0.5, 0.42]) add([0, 5.45, c + d + 0.2], null, r, { ink: 'seal', near: 0.5 });

  // The face, last to come: eyes, slits, whiskers and nose, each with its lean.
  const face = (x, y, r, lean, ink = 'paper') => {
    const z = x ? HEAD[2] + 0.12 + ROUND[2] * Math.sqrt(1 - (x / ROUND[0]) ** 2 - ((y - HEAD[1]) / ROUND[1]) ** 2) : 2.9;
    add([x, y, z], [0.5 * x, 0, 0.87], 0, { r, ink, lean, near: 0.5, late: true, dark: 0.3 });
  };
  for (const e of [1, -1]) {
    for (const [x, y, r] of [[0.71, 7.4, [0.42, 0.3]], [1, 7.5, [0.56, 0.42]], [1.36, 7.64, [0.44, 0.28]]]) for (const lay of [0.2, 0.2]) face(x * e, y, r, lay * e);
    face(e, 7.5, [0.2, 0.46], 0, 'ink');
    for (const y of [-0.22, 0, 0.22]) face(1.25 * e, 6.76 + y, [0.95, 0.07], 0.8 * e * y);
  }
  face(0, 6.95, [0.26, 0.17], 0);
  return all;
}
let cat;

// The four pictures: which side each shows, where it hangs, and a nudge across.
const PRINTS = [[0, 24, 214, -8], [1, 496, 26, -6], [2, 496, 214, 8], [3, 24, 26, 6]];
const [WIDE, TALL, SMALL] = [120, 160, 11.8];
const [LARGE, MIDDLE, FLOOR] = [31, 312, 360];

/** Where a point falls, seen from `turn` round and a little above: [x, y, nearness]. */
const seen = (turn, tilt) => ([x, y, z]) => {
  const near = x * Math.sin(turn) + z * Math.cos(turn);
  return [x * Math.cos(turn) - z * Math.sin(turn), y * Math.cos(tilt) - near * Math.sin(tilt), near * Math.cos(tilt) + y * Math.sin(tilt)];
};

export default {
  id: 'splats',
  seconds: 17,
  still: 7.9,
  beats: [
    { at: 0, say: 'Four pictures of one cat, one from each side.' },
    { at: 1.6, say: 'Each patch of each picture becomes a soft blob, with a place of its own in space.' },
    { at: 6.4, say: 'Laid down from the farthest to the nearest, about a thousand make a cat you can walk round.' },
    { at: 10.4, say: 'Most of the angles it turns through are in none of the four pictures.' },
  ],
  setup: () => (cat ??= blobs()),

  draw(s, t, data) {
    const round = clamp((t - 6.2) / 8.6);
    const look = seen(2 * Math.PI * round ** 2 * (3 - 2 * round), 0.13);
    const spent = move(t, 1.4, 4.6) * (1 - move(t, 14.6, 2));
    const hung = PRINTS.map(([, x, y, nudge]) => ([u, v]) => [x + WIDE / 2 + nudge + SMALL * u, y + TALL - 22 - SMALL * v]);

    PRINTS.forEach(([side, x, y], k) => {
      const frame = box(x, y, WIDE, TALL);
      s.wash(frame, [[0, y], s.tint(0.4)], [[0, y + 100], 'paper']);
      s.fill(box(x, y + TALL - 30, WIDE, 30), s.tint(0.16));
      paintCat(s, side, hung[k], { unit: SMALL });
      s.fill(frame, 'paper', { alpha: 0.66 * spent }); // its ink has gone across
      s.line(frame, { close: true, w: 3, join: 'miter' });
    });
    s.splat([MIDDLE + 16, FLOOR - 4], [180, 30], 0, s.tint(0.42), 0.9 * spent);

    // The feet come first and the face last, and they all go back together.
    const lie = data.map((one) => {
      const wait = one.late ? 3.4 : 0.3 * one.at[1] + 0.6 * one.luck;
      const there = move(t, 1.2 + wait, 1.7) * (1 - move(t, 14.6 + 0.6 * one.luck, 1.5));
      const [u, v, depth] = look(one.at);
      const [a, b, c] = one.out ? look(one.out) : [0, 0, 1];
      return { ...one, there, u, v, depth: depth + one.near, a, b, c, hidden: c < -0.1 };
    });
    for (const { at, out, r, ink, dark, lean, luck, there, u, v, a, b, c, hidden } of lie.sort((p, q) => p.depth - q.depth)) {
      if (there <= 0 || (hidden && there > 0.97)) continue;
      const lit = out ? clamp(-0.5 * a + 0.6 * b + 0.62 * c) ** 3 : 0.1;
      const tone = s.stock === 'dark' ? lerp(0.55, 1, lit) : lerp(1, 0.5, lit);
      // Each comes from the picture that shows it best.
      const best = out ? [out[2], out[0], -out[2], -out[0]] : [0, luck, 1, 0];
      const from = best.indexOf(Math.max(...best));
      const [x, y] = hung[from](seen((from * Math.PI) / 2, 0)(at));
      const k = lerp(8, LARGE, there);
      const flat = lean === undefined ? [r[0], r[1] * Math.max(0.35, Math.abs(c))] : [r[0] * Math.max(0.12, c), r[1]];
      s.splat(
        [lerp(x, MIDDLE + LARGE * u, there), lerp(y, FLOOR - LARGE * v, there) - 40 * Math.sin(Math.PI * there)],
        flat.map((v) => v * k),
        lean === undefined ? Math.atan2(-b, a) + Math.PI / 2 : -lean,
        ink === 'ink' ? s.tint(Math.round(10 * (tone + dark)) / 10) : ink,
        0.95 * (hidden ? 1 - there : 1) * clamp(12 * there),
      );
    }
  },
};
