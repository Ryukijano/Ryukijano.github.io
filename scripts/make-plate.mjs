/**
 * Cuts the plan that src/lib/press.js follows to build the Kanagawa plate.
 *
 *   node scripts/make-plate.mjs
 *
 * The plate is one flat photograph, so how each part was made has to be read
 * back out of it. This reads the master and writes a small lossless picture, a
 * quarter of its size, that holds one number for every texel:
 *
 *     0-5      the print, by the block that prints there
 *     8-13     the same, where a line of the key block runs over it
 *     16       a pixel
 *     32-207   a wire and the ground beside it, by the moment the tracing arrives
 *     208-255  the inside of a cell, or a drop of spray, by the moment it fills
 *
 * Red and green hold that number. Blue holds it too, plus up to seven eighths
 * of a step for the outlines, which are drawn alone on black and would stutter.
 *
 * Takes about half a minute. Coordinates below are pixels of the master.
 */
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { GRID } from '../src/lib/press.js';

const ROOT = resolve(import.meta.dirname, '..');
const MASTER = join(ROOT, 'media', 'assets', 'images', 'kanagawa-master-3923.jpg');
const OUT = join(ROOT, 'public', 'assets', 'images', 'kanagawa-build.webp');

const [PAPER, YELLOW, SAGE, SKY, MID, DARK] = [0, 1, 2, 3, 4, 5];
const [KEY, PIXEL, WIRE, FILL] = [8, 16, 32, 208];

const { data, info } = await sharp(MASTER).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const chance = (a, b) => Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1;
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const light = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
const at = (x, y) => (clamp(Math.round(y), 0, H - 1) * W + clamp(Math.round(x), 0, W - 1)) * 3;
const rgb = (x, y) => data.subarray(at(x, y), at(x, y) + 3);

/** Mean colour of a small box, and how much it varies inside. */
function patch(x, y, w = 4, h = 4) {
  const sum = [0, 0, 0];
  let squares = 0;
  for (let j = -h; j <= h; j += 1) {
    for (let i = -w; i <= w; i += 1) {
      const p = rgb(x + i, y + j);
      for (let k = 0; k < 3; k += 1) {
        sum[k] += p[k];
        squares += p[k] ** 2;
      }
    }
  }
  const n = (2 * w + 1) * (2 * h + 1);
  const mean = sum.map((v) => v / n);
  return { mean, spread: Math.sqrt(Math.max(0, squares / n - mean.reduce((s, v) => s + v * v, 0))) };
}

/** Running maximum (or minimum) over a square: grows or shrinks what is bright. */
function grow(src, w, r, out = true) {
  const h = src.length / w;
  const pass = (from, dx, dy) =>
    from.map((_, i) => {
      const x = i % w;
      const y = (i / w) | 0;
      let v = out ? 0 : 255;
      for (let k = -r; k <= r; k += 1) {
        const [xx, yy] = [x + k * dx, y + k * dy];
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        v = out ? Math.max(v, from[yy * w + xx]) : Math.min(v, from[yy * w + xx]);
      }
      return v;
    });
  return pass(pass(src, 1, 0), 0, 1);
}
const shrink = (src, w, r) => grow(src, w, r, false);

/** Takes a mask apart into its separate pieces, corners counting as touching. */
function* pieces(mask, w) {
  for (let seed = 0; seed < mask.length; seed += 1) {
    if (!mask[seed]) continue;
    const found = [seed];
    let [left, right, top, bottom] = [w, 0, Infinity, 0];
    mask[seed] = 0;
    for (const i of found) {
      const [x, y] = [i % w, (i / w) | 0];
      [left, right, top, bottom] = [Math.min(left, x), Math.max(right, x), Math.min(top, y), Math.max(bottom, y)];
      for (const d of [1, -1, w, -w, w + 1, w - 1, 1 - w, -1 - w]) {
        if (!mask[i + d]) continue;
        mask[i + d] = 0;
        found.push(i + d);
      }
    }
    yield { found, left, right, top, bottom };
  }
}

/** Mean over a square of any size, by adding the picture up once. */
function average(f, w, h, r) {
  const total = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y += 1) {
    let row = 0;
    for (let x = 0; x < w; x += 1) {
      row += f(y * w + x);
      total[(y + 1) * (w + 1) + x + 1] = total[y * (w + 1) + x + 1] + row;
    }
  }
  return (x, y) => {
    const [l, t, e, b] = [Math.max(0, x - r), Math.max(0, y - r), Math.min(w, x + r + 1), Math.min(h, y + r + 1)];
    const sum = (xx, yy) => total[yy * (w + 1) + xx];
    return (sum(e, b) - sum(e, t) - sum(l, b) + sum(l, t)) / ((e - l) * (b - t));
  };
}

// ------------------------------------------------------------------ the print

/** The print, and the strip where it frays into pixels, end before here. */
const PW = 1520;
const N = PW * H;

/** Shapes drawn by eye, where colour alone cannot tell one block from another. */
const stencil = async (left, width, ...shapes) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${H}" viewBox="${left} 0 ${width} ${H}">` +
        `${shapes.map((points) => `<polygon fill="#fff" points="${points}"/>`).join('')}</svg>`,
    ),
  )
    .flatten({ background: '#000' })
    .extractChannel(0)
    .raw()
    .toBuffer();

const sky = await stencil(
  0, PW,
  '0,0 1520,0 1520,1000 1290,900 1215,700 1260,640 1170,590 1115,470 1050,385 950,320 840,300 700,325 600,370 490,425 345,560 255,665 200,692 90,712 0,700',
  '1080,668 1035,672 1018,690 995,690 960,705 935,735 922,780 918,830 908,880 912,920 930,985 950,1030 1010,1130 1120,1225 1200,1262 1520,1262 1520,900 1300,700',
);
const boats = await stencil(
  0, PW,
  '52,878 62,878 140,985 232,1062 255,1085 330,1118 450,1170 480,1178 550,1196 520,1212 436,1256 384,1277 300,1270 262,1272 196,1172 205,1120 190,1072 146,1048 150,1028 98,1000',
  '943,1335 960,1360 1010,1405 1070,1455 1180,1490 1520,1545 1520,1645 1240,1640 1090,1540 1000,1445 950,1385',
);
const farSea = await stencil(0, PW, '0,690 60,700 120,702 195,676 215,668 120,745 0,790');
const slip = await stencil(0, PW, '94,247 210,247 210,592 94,592');

// ----------------------------------------------------------------- the pixels

/** Column and row of the pixel grid at a point, by the cubic fitted to the master. */
const bow = (c, x, y) =>
  [1, x, y, x * x, x * y, y * y, x ** 3, x * x * y, x * y * y, y ** 3].reduce((sum, term, i) => sum + term * c[i], 0);
const cellAt = (x, y) => GRID.map((c) => bow(c, x / W - 0.45, y / H - 0.5));
const [PITCH, COLUMNS, ROWS] = [14.7, 268, 150];

function centre(c, r) {
  let [x, y] = [W * 0.45 + (c - 119.4) * PITCH, H * 0.5 + (r - 73.2) * PITCH];
  for (let turn = 0; turn < 6; turn += 1) {
    const [gx, gy] = cellAt(x, y);
    x += (c + 0.5 - gx) * PITCH;
    y += (r + 0.5 - gy) * PITCH;
  }
  return [x, y];
}

/**
 * A pixel on its own is flat inside and differs from what lies on every side.
 * Those near the edges of the grid have drifted off it, so look around a little.
 */
function alone(x, y) {
  let best = { score: 0 };
  const search = (cx, cy, step) => {
    for (let j = -2; j <= 2; j += 1) {
      for (let i = -2; i <= 2; i += 1) {
        const [px, py] = [cx + i * step, cy + j * step];
        const inside = patch(px, py);
        if (inside.spread > 17) continue;
        const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([ux, uy]) =>
          apart(inside.mean, patch(px + ux * 9.4, py + uy * 9.4, uy ? 3 : 1, ux ? 3 : 1).mean),
        );
        const score = Math.min(...sides) - 1.2 * inside.spread;
        if (score > best.score) best = { score, x: px, y: py, mean: inside.mean };
      }
    }
  };
  search(x, y, 2.5);
  if (best.score) search(best.x, best.y, 1);
  return best.score > 18 ? best : null;
}

/** Every colour the print uses outside its sky. */
const INKS = [
  [247, 240, 215], [229, 218, 196], [165, 205, 195], [245, 200, 80],
  [40, 110, 165], [90, 148, 186], [110, 130, 142], [62, 89, 133], [28, 38, 88],
];

/** Each square as left, right, top and bottom. Neighbours share an edge exactly. */
const squares = [];
const cell = (c, r) =>
  squares.push([centre(c - 0.5, r)[0], centre(c + 0.5, r)[0], centre(c, r - 0.5)[1], centre(c, r + 0.5)[1]]);
const stray = ({ x, y }, half) => squares.push([x - half, x + half, y - half, y + half]);
for (let r = 0; r < ROWS; r += 1) {
  for (let c = 34; c < 192; c += 1) {
    const [x, y] = centre(c, r);
    if (y < -6 || y > H + 6) continue;
    if (c >= 91 && c < 150) {
      cell(c, r);
      continue;
    }
    if (c >= 150) {
      // Above the wave the pixels scatter over open black, so only lit ones
      // count. Where the net begins they give way to it by chance.
      if (x + y < 2945) {
        const lone = alone(x, y) ?? { x, y, ...patch(x, y) };
        if (light(lone.mean) > 34) stray(lone, 10);
      } else if (chance(c, r) < (164 - c) / 13) cell(c, r);
      continue;
    }
    const lone = c < 86 && alone(x, y);
    const here = lone || { x, y, ...patch(x, y) };
    const inSky = here.y > 0 && here.y < H && sky[Math.round(here.y) * PW + Math.round(here.x)];
    const strange = inSky || Math.min(...INKS.map((ink) => apart(ink, here.mean))) > 46;
    // Between columns 77 and 91 the rest go over by chance, so the print frays.
    if (lone && strange) stray(lone, 8);
    else if (chance(c, r) < (c - 77) / 15 || (c > 76 && !inSky && strange && here.spread < 16)) cell(c, r);
  }
}
/** Which texels of the print's own strip a pixel covers, with its soft edge. */
const pixelled = new Uint8Array(N);
for (const [l, e, t, b] of squares) {
  for (let y = Math.max(0, Math.round(t - 2)); y < Math.min(H, b + 2); y += 1) {
    for (let x = Math.round(l - 2); x < Math.min(PW, e + 2); x += 1) pixelled[y * PW + x] = 1;
  }
}

// ----------------------------------------------------------------- the blocks

const lum = new Uint8Array(N);
const green = new Uint8Array(N);
const bluish = new Uint8Array(N);
for (let i = 0; i < N; i += 1) {
  const p = rgb(i % PW, (i / PW) | 0);
  lum[i] = light(p);
  green[i] = p[1];
  bluish[i] = (p[2] - p[0] > 18 && lum[i] < 172) || lum[i] < 62 ? 1 : 0;
}
// Haze lifts the darks at the left, so dark and mid blue are split around the
// local mean of the two rather than at one value.
const blueGreen = average((i) => bluish[i] * green[i], PW, H, 90);
const blueShare = average((i) => bluish[i], PW, H, 90);
const inky = green.map((g, i) => {
  const [x, y] = [i % PW, (i / PW) | 0];
  return bluish[i] && g < clamp(blueGreen(x, y) / (blueShare(x, y) || 1) + 2, 78, 101) ? 255 : 0;
});
const broad = grow(shrink(inky, PW, 4), PW, 5);
const unlined = shrink(grow(lum, PW, 7), PW, 7);

const block = new Uint8Array(N);
/** Lines, pixels and soft edges have no block of their own yet. */
const open = new Uint8Array(N);
const line = new Uint8Array(N);
for (let i = 0; i < N; i += 1) {
  const [r, g, b] = rgb(i % PW, (i / PW) | 0);
  const l = lum[i];
  const mid = b - r > 40 && !inky[i] && l < 176;
  const thin = unlined[i] - l > (sky[i] ? 22 : 40) && l < (sky[i] ? 96 : 150) && !mid;
  if (pixelled[i]) open[i] = 1;
  else if (slip[i]) block[i] = SKY; // press.js keeps the slip clear itself
  // Where the sky frays, odd dark squares are not lines of the drawing.
  else if (sky[i] && i % PW > (i < 200 * PW ? 700 : 1080)) block[i] = l > 205 ? PAPER : SKY;
  else if (farSea[i]) block[i] = l > 128 ? PAPER : DARK;
  else if (inky[i] && broad[i] && !(sky[i] && b < r + 6)) block[i] = DARK;
  else if (thin || (inky[i] && !sky[i])) line[i] = open[i] = 1;
  else if (sky[i]) block[i] = l > 205 ? PAPER : mid && b - r > 60 ? MID : SKY;
  else if (boats[i]) block[i] = mid && b - r > 70 ? MID : YELLOW;
  else block[i] = mid ? MID : b - r > -14 && l < 236 ? SAGE : PAPER;
}
// Past the first stray pixels, a speck no larger than one of them is not a line.
for (const { found, left, right, top, bottom } of pieces(line.slice(), PW)) {
  if (left > 900 && right - left < 18 && bottom - top < 18) for (const i of found) line[i] = 0;
}
// A thin halo of one ink round another is only the blur between them.
for (const [ink, r] of [[SAGE, 3], [SKY, 3], [MID, 2]]) {
  const solid = block.map((v, i) => (v === ink && !open[i] ? 255 : 0));
  const kept = grow(shrink(solid, PW, r), PW, r + 1);
  for (let i = 0; i < N; i += 1) if (solid[i] && !kept[i]) open[i] = 1;
}
// Whatever is still open takes the block beside it, working inwards.
const beside = [1, -1, PW, -PW];
for (let edge = [...open.keys()].filter((i) => open[i]); edge.length; ) {
  const taken = [];
  for (const i of edge) {
    const near = beside.map((d) => i + d).filter((j) => j >= 0 && j < N && !open[j]);
    // A line is printed over the lighter of its two sides.
    if (near.length) taken.push([i, Math.min(...near.map((j) => block[j]))]);
  }
  if (!taken.length) break;
  for (const [i, ink] of taken) {
    block[i] = ink;
    open[i] = 0;
  }
  edge = edge.filter((i) => open[i]);
}
// The key block carries the lines and the rim of every dark shape.
const dark = block.map((v) => (v === DARK ? 255 : 0));
const heart = shrink(dark, PW, 2);
const key = line.map((v, i) => ((v && !slip[i]) || (dark[i] && !heart[i]) ? 1 : 0));

// ------------------------------------------------------------------ the wires

const X0 = 2200;
const WW = W - X0;
const NW = WW * H;
const glow = new Float32Array(NW);
for (let i = 0; i < NW; i += 1) glow[i] = Math.sqrt(Math.max(...rgb((i % WW) + X0, (i / WW) | 0)) / 255);

/** Ridges by Steger's method: a wire is where brightness bends hardest, and its slope across is nil. */
const SIGMA = 1.3;
const REACH = 5;
const steps = Array.from({ length: 2 * REACH + 1 }, (_, i) => i - REACH);
const bell = steps.map((d) => Math.exp((-d * d) / (2 * SIGMA ** 2)));
const g0 = bell.map((v) => v / bell.reduce((s, e) => s + e));
const g1 = g0.map((v, i) => (v * steps[i]) / SIGMA ** 2);
const g2 = g0.map((v, i) => (v * (steps[i] ** 2 / SIGMA ** 2 - 1)) / SIGMA ** 2);
const filter = (src, kernel, dx, dy) =>
  src.map((_, i) => {
    const x = i % WW;
    const y = (i / WW) | 0;
    let sum = 0;
    for (let k = -REACH; k <= REACH; k += 1) {
      sum += kernel[k + REACH] * src[clamp(y + k * dy, 0, H - 1) * WW + clamp(x + k * dx, 0, WW - 1)];
    }
    return sum;
  });
const across = filter(glow, g0, 0, 1);
const down = filter(glow, g0, 1, 0);
const [dx1, dy1] = [filter(across, g1, 1, 0), filter(down, g1, 0, 1)];
const [dxx, dyy] = [filter(across, g2, 1, 0), filter(down, g2, 0, 1)];
const dxy = filter(filter(glow, g1, 1, 0), g1, 0, 1);

const bend = new Float32Array(NW);
const ridge = new Map(); // texel -> where the wire's centre is, and which way it runs
for (let i = 0; i < NW; i += 1) {
  const [a, b, c] = [dxx[i], dxy[i], dyy[i]];
  const l = (a + c) / 2 - Math.hypot((a - c) / 2, b);
  bend[i] = Math.max(0, -l);
  if (l > -0.006) continue;
  const m = Math.hypot(b, l - a) || 1;
  const [nx, ny] = [b / m, (l - a) / m];
  const t = -(dx1[i] * nx + dy1[i] * ny) / l;
  if (Math.abs(t * nx) > 0.6 || Math.abs(t * ny) > 0.6) continue;
  ridge.set(i, { x: (i % WW) + t * nx, y: ((i / WW) | 0) + t * ny, tx: -ny, ty: nx, strength: -l });
}

/** Follow one wire from a point, keeping its heading so it carries straight on through crossings. */
const used = new Uint8Array(NW);
function follow(from, dx, dy) {
  const points = [];
  let { x, y } = from;
  for (;;) {
    let best = null;
    // Beside the last point first; failing that, a leap over a crossing.
    for (const [near, far, ahead, along, bias] of [[0, 2.3, 0.6, 0.75, 3], [2.3, 11, 0.93, 0.9, 9]]) {
      let cost = Infinity;
      const n = Math.ceil(far);
      for (let yy = Math.round(y) - n; yy <= y + n; yy += 1) {
        for (let xx = Math.round(x) - n; xx <= x + n; xx += 1) {
          const to = xx >= 0 && xx < WW ? ridge.get(yy * WW + xx) : null;
          if (!to || to.strength < 0.007) continue;
          const [ux, uy] = [to.x - x, to.y - y];
          const d = Math.hypot(ux, uy);
          if (d < 0.45 || d <= near || d > far) continue;
          const turn = (ux * dx + uy * dy) / d;
          const lie = Math.abs(to.tx * dx + to.ty * dy);
          const c = d + bias * (2 - turn - lie) - Math.min(0.5, to.strength * 4);
          if (turn > ahead && lie > along && c < cost) [cost, best] = [c, { i: yy * WW + xx, to }];
        }
      }
      if (best) break;
    }
    if (!best || used[best.i]) return points;
    const { to } = best;
    const s = Math.sign(to.tx * dx + to.ty * dy) || 1;
    [dx, dy] = [0.66 * dx + 0.34 * s * to.tx, 0.66 * dy + 0.34 * s * to.ty];
    const m = Math.hypot(dx, dy);
    [dx, dy, x, y] = [dx / m, dy / m, to.x, to.y];
    points.push([x, y]);
    used[best.i] = 1;
    // The texels beside it belong to the same wire.
    for (const d of [1, -1, WW, -WW, WW + 1, WW - 1, 1 - WW, -1 - WW]) {
      const side = ridge.get(best.i + d);
      if (side && Math.abs(side.tx * dx + side.ty * dy) > 0.8 && Math.abs((side.x - x) * dy - (side.y - y) * dx) > 0.5) {
        used[best.i + d] = 1;
      }
    }
  }
}

let wires = [];
for (const [i, seed] of [...ridge].filter(([, r]) => r.strength > 0.016).sort((a, b) => b[1].strength - a[1].strength)) {
  if (used[i]) continue;
  used[i] = 1;
  const wire = [
    ...follow(seed, seed.tx, seed.ty).reverse(),
    [seed.x, seed.y],
    ...follow(seed, -seed.tx, -seed.ty),
  ];
  if (wire.length > 12) wires.push(wire);
}

/** Join wires whose ends point at each other across a gap: a filled cell, or a faint crossing. */
function mend(gap, aim, agree) {
  const ends = wires.flatMap((wire) =>
    [wire, [...wire].reverse()].map((w) => {
      const [a, b] = [w[0], w[Math.min(w.length - 1, 9)]];
      const m = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
      return [a[0], a[1], (a[0] - b[0]) / m, (a[1] - b[1]) / m];
    }),
  );
  const pairs = [];
  const byX = [...ends.keys()].sort((a, b) => ends[a][0] - ends[b][0]);
  byX.forEach((a, n) => {
    for (let m = n + 1; m < byX.length && ends[byX[m]][0] - ends[a][0] <= gap; m += 1) {
      const [e, f] = [ends[a], ends[byX[m]]];
      const [ux, uy] = [f[0] - e[0], f[1] - e[1]];
      const d = Math.hypot(ux, uy);
      const facing = -(e[2] * f[2] + e[3] * f[3]);
      if (d > gap || facing < agree || a >> 1 === byX[m] >> 1) continue;
      const [out, back] = d > 3 ? [(ux * e[2] + uy * e[3]) / d, -(ux * f[2] + uy * f[3]) / d] : [1, 1];
      if (out > aim && back > aim) pairs.push([d * (17 - 6 * out - 6 * back - 4 * facing), a, byX[m]]);
    }
  });
  const mate = new Map();
  for (const [, a, b] of pairs.sort((p, q) => p[0] - q[0])) {
    if (!mate.has(a) && !mate.has(b)) mate.set(a, b).set(b, a);
  }
  const done = new Set();
  const chain = (end) => {
    const points = [];
    while (end !== undefined && !done.has(end >> 1)) {
      done.add(end >> 1);
      points.push(...(end & 1 ? [...wires[end >> 1]].reverse() : wires[end >> 1]));
      end = mate.get(end ^ 1);
    }
    return points;
  };
  // From the free ends first, then whatever closes on itself.
  const starts = [...ends.keys()].filter((e) => !mate.has(e)).concat([...ends.keys()]);
  wires = starts.map(chain).filter((wire) => wire.length);
}
mend(14, 0.8, 0.85);
mend(26, 0.92, 0.9);
mend(40, 0.965, 0.93);
mend(40, 0.965, 0.93);

const length = (points) =>
  points.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0), 0);
wires = wires.filter((wire) => length(wire) >= 30);

/**
 * The outline of each wave, drawn by eye in the order a hand would take them.
 * A curve is run through the points and then allowed to settle, a few pixels
 * either way, on to the wire it was drawn along.
 */
const OUTLINES = [
  '2366,615 2390,592 2414,560 2445,518 2472,487 2514,445 2564,392 2603,350 2635,318 2677,279 2719,240 2761,203 2798,176 2840,153 2893,129 2945,108 2998,87 3051,71 3103,59 3189,52 3261,54 3328,67 3383,82 3439,101 3494,129 3550,167 3589,200 3622,244 3639,283 3652,333 3678,340 3717,360 3756,392 3789,439 3808,483 3819,533 3822,583 3817,639 3803,705 3790,740 3775,775 3755,818 3720,852 3685,878 3650,895 3600,912 3570,910 3557,896',
  '3557,896 3570,875 3600,850 3614,830 3622,800 3616,775 3600,770 3550,763 3522,752 3500,735 3490,715 3487,703 3497,694 3530,692 3560,682 3580,668 3592,652 3589,635 3584,612 3550,602 3511,596 3478,578 3458,550 3461,523 3494,517 3514,506 3529,478 3525,444 3517,424 3467,418 3406,418 3350,423 3311,403 3304,386 3331,381 3344,361 3342,339 3328,326 3289,329 3256,342 3217,367 3178,392 3133,410 3089,419 3061,414 3024,403 3015,379 3035,366 3053,363 3051,337 3030,320 2998,310 2961,308 2924,315 2898,329 2872,363 2869,380',
  '2869,380 2903,386 2935,394 2961,408 2980,434 2998,468 3019,500 3040,532 3051,558 3061,592 3053,634 3037,660 3016,680 2998,668 2990,647 2972,621 2945,608 2919,606 2903,623 2902,665 2890,713 2872,755 2848,789 2822,792 2808,778 2816,765 2806,750 2777,752 2748,755 2719,742 2693,715 2682,692 2684,674 2703,665 2706,652 2693,628 2666,613 2640,610 2608,620 2577,639 2556,660 2545,686 2542,723 2551,760 2572,792',
  '3521,481 3472,492 3428,517 3394,542 3372,572 3361,606 3358,656 3359,699 3370,760 3400,840 3450,920 3520,1000 3600,1070 3660,1118 3720,1160 3754,1180 3827,1204',
  '2480,1144 2514,1107 2540,1073 2561,1018 2572,970 2587,928 2603,886 2619,839 2635,797 2650,773 2666,770 2682,786 2695,813 2706,855 2716,902 2724,950 2737,1002 2756,1044 2777,1070 2803,1082 2830,1078 2851,1060 2866,1028 2887,986 2908,963 2930,948 2943,952 2958,981 2977,1023 2995,1065 3019,1113 3040,1150 3058,1197 3080,1217 3112,1213 3140,1207 3183,1222 3217,1243 3254,1267 3301,1292 3338,1306 3375,1312',
  '2368,1449 2401,1461 2440,1474 2479,1484 2512,1486 2540,1478 2560,1462 2580,1435 2592,1400 2603,1360 2610,1320 2615,1285 2625,1257 2640,1246 2655,1255 2664,1285 2668,1320 2676,1355 2690,1388 2710,1413 2740,1436 2785,1460 2835,1477 2896,1483 2951,1474 3007,1461 3062,1444 3112,1427 3148,1412 3185,1396 3233,1377 3275,1356 3317,1338 3359,1322 3396,1306 3448,1285 3501,1267 3554,1248 3606,1231 3659,1222 3712,1214 3764,1209 3827,1205 3920,1206',
  '3104,1593 3114,1564 3125,1533 3138,1509 3159,1488 3185,1480 3206,1490 3225,1512 3237,1527 3222,1556 3238,1567 3259,1577 3290,1579 3322,1577 3333,1596 3343,1622 3364,1626 3385,1606 3401,1585 3422,1564 3454,1553 3485,1550 3512,1562 3527,1585 3543,1620 3559,1617 3577,1606 3590,1570 3590,1533 3575,1501 3543,1480 3512,1454 3488,1433 3490,1401 3509,1386 3530,1390 3548,1406 3548,1425 3570,1438 3601,1443 3627,1456 3648,1480 3664,1490 3683,1485 3693,1459 3690,1427 3693,1398 3712,1390 3733,1396 3759,1417 3785,1438 3817,1462 3843,1485 3870,1477 3885,1496 3917,1509',
  '2373,1763 2412,1736 2451,1708 2496,1674 2540,1647 2579,1627 2618,1616 2657,1599 2696,1577 2740,1561 2784,1549 2829,1544 2873,1542 2918,1545 2962,1551 3007,1561 3051,1574 3090,1591 3122,1609 3159,1629 3201,1647 3243,1666 3290,1682 3343,1694 3396,1700 3448,1702 3501,1702 3554,1701 3606,1699 3659,1696 3712,1690 3764,1679 3817,1668 3870,1655 3920,1642',
  '2785,1747 2798,1730 2823,1738 2862,1740 2912,1731 2940,1741 2965,1761 2959,1780 2940,1802 2968,1813 3007,1819 3040,1811 3079,1799 3104,1800 3122,1824 3148,1845 3162,1868 3170,1882 3148,1913 3162,1924 3193,1908 3222,1890 3243,1863 3256,1837 3267,1803 3290,1774 3317,1779 3343,1803 3370,1826 3388,1847 3390,1879 3385,1905 3354,1905 3340,1916 3348,1947 3364,1968 3390,1971 3417,1990 3438,2016 3422,2053 3448,2063 3490,2058 3527,2042 3570,2034 3606,2024 3648,2013 3690,2010 3733,2016 3759,2029 3775,2053 3793,2076 3817,2082 3838,2066 3846,2021 3843,1990 3827,1963 3801,1932 3775,1900 3748,1863 3727,1824 3743,1800 3770,1784 3801,1784 3827,1803 3838,1826 3864,1824 3896,1813 3920,1797',
  '2640,1648 2684,1669 2729,1697 2762,1727 2790,1752 2829,1777 2862,1808 2884,1841 2896,1874 2890,1902 2873,1927 2851,1941 2829,1944 2821,1927 2818,1897 2784,1899 2757,1913 2750,1941 2737,1969 2740,2002 2729,2036 2707,2055 2679,2047 2640,2019 2601,1991 2562,1963 2523,1948 2484,1948 2440,1961 2401,1974 2365,1983',
  '2973,1830 2987,1869 3007,1897 3040,1927 3084,1961 3123,1987 3170,2013 3217,2040 3259,2060 3301,2084 3343,2105 3385,2124 3422,2142 3448,2155',
  '2345,1173 2393,1165 2445,1155 2482,1134 2498,1065 2514,1002 2540,960 2566,939',
  '2708,828 2745,855 2777,897 2800,939 2803,965 2793,981 2772,973 2745,952 2724,931',
].map((points) => points.split(' ').map((p) => p.split(',').map(Number)));

function settle(points) {
  const curve = [];
  points.slice(1).forEach((c, i) => {
    const b = points[i];
    const [a, d] = [points[i - 1] ?? b, points[i + 2] ?? c];
    const n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4));
    for (let k = 0; k < n; k += 1) {
      const t = k / n;
      curve.push([0, 1].map((q) =>
        b[q] + 0.5 * t * (c[q] - a[q] + t * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + t * (3 * (b[q] - c[q]) + d[q] - a[q]))),
      ));
    }
  });
  // Cheapest set of sideways moves: towards the ridge, but never a sudden one.
  const moves = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
  const shifted = curve.map(([x, y], i) => {
    const [p, q] = [curve[Math.max(0, i - 2)], curve[Math.min(curve.length - 1, i + 2)]];
    const m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return moves.map((s) => [x - (s * (q[1] - p[1])) / m, y + (s * (q[0] - p[0])) / m]);
  });
  const pull = ([x, y]) => -Math.min(0.12, bend[clamp(Math.round(y), 0, H - 1) * WW + clamp(Math.round(x) - X0, 0, WW - 1)]) * 40;
  let cost = moves.map((_, k) => pull(shifted[0][k]));
  const from = shifted.slice(1).map((options) => {
    const best = moves.map((s) => moves.reduce((b, r, k) => (cost[k] + (s - r) ** 2 < cost[b] + (s - moves[b]) ** 2 ? k : b), 0));
    cost = moves.map((s, k) => cost[best[k]] + (s - moves[best[k]]) ** 2 + pull(options[k]));
    return best;
  });
  let k = cost.indexOf(Math.min(...cost));
  const settled = [shifted.at(-1)[k]];
  for (let i = from.length - 1; i >= 0; i -= 1) settled.push(shifted[i][(k = from[i][k])]);
  return settled.reverse().map(([x, y]) => [x - X0, y]);
}
const outlines = OUTLINES.map(settle);

// -------------------------------------------------------------- filled cells

const disc = (r) => {
  const all = [];
  for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) if (Math.hypot(x, y) < r + 0.3) all.push(y * WW + x);
  return all;
};
const [SMALL, WIDE] = [disc(4), disc(6)];
const tone = (i) => rgb((i % WW) + X0, (i / WW) | 0);
function blend(texels) {
  const sum = [0, 0, 0];
  for (const i of texels) for (let k = 0; k < 3; k += 1) sum[k] += tone(i)[k] / texels.length;
  return sum;
}
const around = average((i) => glow[i] ** 2, WW, H, 45);

/** A small disc fits inside a filled cell, lit and all of one colour. It does not fit inside a wire. */
const room = new Uint8Array(NW);
for (let y = 6; y < H - 6; y += 1) {
  for (let x = 6; x < WW - 6; x += 1) {
    const here = SMALL.map((d) => y * WW + x + d);
    const floor = Math.sqrt(clamp(around(x, y) * 0.75 + 0.13, 0.31, 0.67));
    if (here.some((i) => glow[i] <= floor)) continue;
    const mean = blend(here);
    if (here.reduce((sum, i) => sum + apart(tone(i), mean) ** 2, 0) < 900 * here.length) room[y * WW + x] = 1;
  }
}
const filled = new Uint16Array(NW);
const cells = [{}];
const swell = (texels, by) => new Set([...texels].flatMap((i) => by.map((d) => i + d)).filter((i) => i >= 0 && i < NW));
function keep(texels, cell) {
  for (const i of texels) filled[i] = cells.length;
  cells.push(cell);
}
for (const { found, left, right, top, bottom } of pieces(room, WW)) {
  // Crowded lines make such patches too, and so does the haze at the right. A
  // cell stands out from whatever is round it, and does not lie on an outline.
  const mean = blend(found);
  const inside = swell(found, WIDE);
  const contrast = apart(mean, blend([...swell(inside, WIDE)].filter((i) => !inside.has(i))));
  if (found.length < 45 || (contrast < 85 && contrast < 0.45 * Math.hypot(...mean))) continue;
  const [x, y] = [(left + right) / 2, (top + bottom) / 2];
  if (outlines.some((points) => points.some((p) => Math.hypot(p[0] - x, p[1] - y) < 12.5))) continue;
  // These are only the disc's centres. The rest of the cell, its edge, goes
  // with the wires, so that every cell is outlined and then filled.
  keep(found, { left, right });
}
// Drops of spray: whatever stands on its own in the hollow of the wave.
const hollow = await stencil(
  X0, WW,
  '3372,600 3380,556 3422,544 3453,544 3453,578 3476,622 3478,711 3506,774 3572,791 3578,828 3576,872 3547,889 3558,922 3644,928 3756,856 3789,817 3813,767 3824,711 3923,711 3923,1178 3778,1167 3700,1136 3602,1078 3511,994 3444,894 3394,789 3373,711',
);
const spray = Uint8Array.from(glow, (v, i) => (hollow[i] && v > 0.62 ? 1 : 0));
for (const { found, left, right } of pieces(spray, WW)) {
  if (found.length > 20 && right - left < 70) keep(swell(found, WIDE), { drop: true });
}

// ------------------------------------------------------------------- the plan

const [DW, DH] = [Math.round(W / 4), Math.round(H / 4)];
const plan = new Uint8Array(DW * DH).fill(PIXEL);
const eighths = new Uint8Array(DW * DH);
const when = new Float32Array(DW * DH);
const nearest = new Float32Array(DW * DH).fill(Infinity);

/** Lay a stroke down along its length, from one moment to another, `reach` pixels either side. */
function lay(points, start, end, reach, over = 0) {
  const total = length(points);
  let run = 0;
  points.forEach(([x, y], i) => {
    if (i) run += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
    const [tx, ty, r] = [(x + X0) / 4, y / 4, reach / 4];
    for (let yy = Math.max(0, Math.floor(ty - r)); yy <= Math.min(DH - 1, ty + r); yy += 1) {
      for (let xx = Math.max(0, Math.floor(tx - r)); xx <= Math.min(DW - 1, tx + r); xx += 1) {
        const d = Math.hypot(xx + 0.5 - tx, yy + 0.5 - ty) * 4;
        const k = yy * DW + xx;
        if (d > reach) continue;
        const now = start + ((end - start) * run) / total;
        // Where two cross, the first to arrive draws the crossing for both.
        if (d < 3 && nearest[k] < 3) when[k] = Math.min(when[k], now);
        else if (d - over < nearest[k]) when[k] = now;
        nearest[k] = Math.min(nearest[k], d - over);
      }
    }
  });
}
// The outlines come first, overlapping; then the net, swept from the pixels
// outwards. A long wire takes longer, which is what makes the front ragged.
const sweep = (x, y) => 0.24 + 0.5 * clamp((x - 160) / (WW - 160)) + (0.03 * y) / H;
const STARTS = [0, 0.1, 0.18, 0.16, 0.22, 0.28, 0.33, 0.3, 0.36, 0.32, 0.42, 0.14, 0.26];
outlines.forEach((points, i) => lay(points, STARTS[i] * 0.9, STARTS[i] * 0.9 + length(points) * 0.0001, 4.2, 20));
for (const wire of wires) {
  const [a, b] = [wire[0], wire.at(-1)];
  const points = (b[0] - a[0]) * 0.8 + (b[1] - a[1]) * 0.6 < 0 ? [...wire].reverse() : wire;
  const [x, y] = points[0];
  const start = sweep(x, y) + 0.05 * chance(x | 0, y | 0);
  lay(points, start, Math.min(0.97, start + length(points) * 0.000175 + 0.01), 30);
}

for (let y = 0; y < DH; y += 1) {
  for (let x = 0; x < DW; x += 1) {
    const i = y * DW + x;
    const [px, py] = [x * 4, y * 4];
    if (px + 4 <= PW) {
      const votes = new Uint8Array(6);
      let lines = 0;
      for (let k = 0; k < 16; k += 1) {
        const j = (py + (k >> 2)) * PW + px + (k & 3);
        votes[block[j]] += 1;
        lines += key[j];
      }
      plan[i] = votes.indexOf(Math.max(...votes)) + (lines > 2 ? KEY : 0);
    } else if (px >= X0) {
      const id = filled[(py + 2) * WW + Math.min(WW - 1, px - X0 + 2)];
      const { left, right, drop } = cells[id];
      if (drop) plan[i] = FILL + 40 + Math.floor(8 * chance(id, 3));
      else if (id) {
        const wipe = clamp((px - X0 - left + 4) / (right - left + 9));
        plan[i] = FILL + Math.round(47 * clamp(0.78 * clamp((left - 150) / (WW - 150)) + 0.14 * chance(id, 7) + 0.08 * wipe));
      } else {
        // Open ground takes its own faint colour as the tracing goes by
        const now = 175 * (nearest[i] < Infinity ? when[i] : sweep(px - X0, py) + 0.1);
        plan[i] = WIRE + Math.floor(now);
        if (nearest[i] < 0) eighths[i] = Math.floor((now % 1) * 8);
      }
    }
  }
}
for (const square of squares) {
  const [l, e, t, b] = square.map((v) => Math.round(v / 4));
  for (let y = Math.max(0, t); y < Math.min(DH, b); y += 1) plan.fill(PIXEL, y * DW + l, y * DW + e);
}

const rgbPlan = Uint8Array.from({ length: plan.length * 3 }, (_, i) => plan[(i / 3) | 0] + (i % 3 === 2 ? eighths[(i / 3) | 0] : 0));
const { size } = await sharp(rgbPlan, { raw: { width: DW, height: DH, channels: 3 } })
  .webp({ lossless: true, effort: 6 })
  .toFile(OUT);
console.log(
  `${DW}x${DH}  ${squares.length} pixels, ${outlines.length} outlines, ${wires.length} wires, ` +
    `${cells.length - 1} filled cells  ${(size / 1000).toFixed(0)} kB`,
);
