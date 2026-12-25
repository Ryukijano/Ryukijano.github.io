import { W, box, clamp, curve, lerp, move, random } from '../geometry.js';

/**
 * How fast a DGX Spark copies data, against how much of it there is, as a sea
 * cliff. Reads and writes are counted together.
 * It is to scale from the bottom of the land, which is nought: four GB/s to a
 * unit of the sheet, a stratum every 50, and the sea at the 273 GB/s that the
 * memory is rated for. The five readings lettered below are exact and evenly
 * spaced. The one at 8 MB is from a finer run, which also fixes the fall at 10,
 * 12 and 14; the rest of the land is drawn.
 */
const FLOOR = 354;
const y = (rate) => FLOOR - rate / 4;
const SEA = y(273);
const READINGS = [['4 MB', 978.15, 76], ['8 MB', 1219.3, 207], ['16 MB', 275.98, 338], ['64 MB', 211.56, 469], ['4 GB', 201.7, 600]];

const next = random(4);
const shake = (v) => v + 2.6 * (next() - 0.5);
const profile = [
  [-24, 950], [30, 966], [76, 978.15], [98, 1012], [114, 1078], [132, 1104], [150, 1172], [176, 1196], [207, 1219.3], [226, 1212], [237, 1186], [241, 1120],
  [233, 1040], [238, 930], [232, 850], [241, 700], [238, 600], [249, 471], [264, 440], [284, 402], [299, 362], [313, 325], [338, 275.98], [370, 258], [410, 224], [469, 211.56], [540, 207], [600, 201.7], [664, 198],
].map(([x, rate]) => [x, y(rate)]);
const land = profile.flatMap((a, k) => {
  const b = profile[k + 1];
  return b ? [a, ...[1 / 3, 2 / 3].map((t) => [shake(lerp(a[0], b[0], t)), Math.max(y(1219.3), shake(lerp(a[1], b[1], t)))])] : [a];
});
const under = [...land, [664, FLOOR], [-24, FLOOR]];

/** Where the land ends at height `at`, walking in from the sea. */
const edge = (at) => {
  const k = land.findLastIndex((p, n) => n + 1 < land.length && p[1] <= at && land[n + 1][1] > at);
  return k < 0 ? 664 : lerp(land[k][0], land[k + 1][0], (at - land[k][1]) / (land[k + 1][1] - land[k][1]));
};
/** How high the ground is at `x`, as far as the brink. */
const ground = (x) => {
  const k = land.findIndex((p, n) => p[0] <= x && land[n + 1][0] > x);
  return lerp(land[k][1], land[k + 1][1], (x - land[k][0]) / (land[k + 1][0] - land[k][0]));
};

// Strata, gouged out of the block: tapered cuts that crowd towards the light
// on the face, and leave room for the numerals.
const NUMERALS = [[34, 124, 112, 162], [126, 252, 60, 118], [548, 664, 306, FLOOR]];
const cuts = [];
for (let rate = 50; rate < 1200; rate += 50) {
  const [at, face] = [y(rate), edge(y(rate))];
  let x = face - 1;
  while (x > -24) {
    const lit = rate > 273 ? Math.exp((x - face) / 80) : 0.12;
    const [long, deep] = [lerp(8, 20 + 44 * lit, next()), 0.55 + 0.95 * lit];
    if (!NUMERALS.some(([l, r, u, d]) => at > u && at < d && x > l && x - long < r)) {
      cuts.push([[x, at - deep], [x - long * 0.35, at - deep], [x - long, at], [x - long * 0.35, at + deep], [x, at + deep]]);
    }
    x -= long + lerp(4, 22, next()) * (1.2 / (lit + 0.2));
  }
}

// The ink goes down with a torn edge, not a ruled one.
const torn = curve((at) => [7 * next(), at], 0, FLOOR + 1, 34);
const TURN = (2 * Math.PI) / 15;

export default {
  id: 'cache-cliff',
  seconds: 15,
  still: 12.6,
  small: { at: [0, 46] },
  beats: [
    { at: 0, say: 'Height is speed. Further right, there is more data to copy.' },
    { at: 1.4, say: 'The red line is 273 GB/s, all that the memory is rated for.' },
    { at: 3.2, say: 'At 4 and 8 MB the land stands far above it, because the data fits in cache.' },
    { at: 7.2, say: 'Between 8 and 10 MB the ground gives way.' },
    { at: 9.8, say: 'After that it comes from memory, at about three-quarters of the rated speed.' },
  ],

  draw(s, t) {
    const on = 1 - move(t, 14, 1);
    const sky = s.stock === 'dark' ? [0, 0.05, 0.3] : [0.56, 0.28, 0];
    const band = (from, to) => box(-20, from, W + 40, to - from);
    s.wash(band(-60, 90), [[0, 0], s.tint(sky[0])], [[0, 90], s.tint(sky[1])]);
    s.wash(band(89.5, FLOOR), [[0, 89.5], s.tint(sky[1])], [[0, SEA - 30], s.tint(sky[2])]);

    // Sea level is the mean of a slow swell that dies away on the rocks.
    const flood = move(t, 0.9, 1.4);
    const swell = (x) => 1.8 * clamp((x - 350) / 90) * Math.sin(x / 9 - 3 * TURN * t);
    const surface = curve((x) => [x, SEA + swell(x)], W + 20, 300, 90);
    s.wash([...surface, [300, FLOOR], [W + 20, FLOOR]], [[0, SEA], s.tint(0.5)], [[0, SEA + 22], s.tint(0.2)], { alpha: flood * on });
    s.line(surface, { p: flood, stroke: 'seal', w: 2.8, alpha: on });

    // The ink follows the traveller to the brink, then goes over it.
    const x = lerp(-16, 218, move(t, 2.6, 4));
    const reached = lerp(lerp(x, 240, move(t, 6.3, 0.7)), 668, move(t, 7.6, 3.2));
    s.fill(under, 'paper');
    s.line(land, { stroke: 'faint', w: 1.2 });
    s.group({ clip: [[-30, 0], ...torn.map(([a, b]) => [reached + a, b]), [-30, FLOOR]] }, () => {
      s.fill(under, s.mix('paper', 'ink', on));
      s.group({ clip: under }, () => s.shape((pen) => {
        for (const cut of cuts) {
          cut.forEach(([a, b], k) => (k ? pen.lineTo(a, b) : pen.moveTo(a, b)));
          pen.closePath();
        }
      }, { fill: 'paper' }));
    });

    const stride = 3.4 * Math.sin(x / 3.4 + 1.3);
    s.group({ at: [x, ground(x) + 0.6], alpha: move(t, 2.6, 0.3) * on }, () => {
      s.lines([[[-0.6, -7], [-1.4 - stride, 0]], [[0.8, -7], [1.2 + stride, 0]], [[2, -13], [7.6, -10.4]]], { w: 2 });
      s.line([[7, -14.5], [9.8, 0]], { w: 1.3 });
      s.fill([[-2.4, -16], [3.2, -15.6], [4.6, -6], [-5, -6]]);
      s.fill([[-7.4, -18.2], [9.4, -15.6], [2.2, -23]]);
      // What he carries grows from four to eight.
      s.dot([-5, -12], lerp(2, 4, move(t, 3.4, 2.8)));
    });
    s.group({ at: [556, SEA + swell(556) + 1], turn: 0.035 * Math.sin(2 * TURN * t), alpha: move(t, 1, 0.8) * on }, () => {
      s.fill([[-3, -7], [-3, -40], [16, -11]], 'paper');
      s.line([[-3, -7], [-3, -40], [16, -11]], { close: true, w: 1.5 });
      s.line([[-3, -4], [-3, -43]], { w: 1.8 });
      s.fill([[-19, -5], [19, -6], [12, 2.5], [-13, 2.5]]);
    });

    // Gulls, for the size of the drop.
    for (const [gx, gy, wide] of [[312, 128, 9], [340, 104, 11], [330, 158, 7]]) {
      const [cx, cy] = [gx + 9 * Math.sin(TURN * t + gy), gy + 4 * Math.cos(TURN * t + gx)];
      s.shape((pen) => {
        pen.moveTo(cx - wide, cy - wide * 0.3);
        pen.quadraticCurveTo(cx - wide * 0.4, cy - wide * 0.55, cx, cy);
        pen.quadraticCurveTo(cx + wide * 0.4, cy - wide * 0.6, cx + wide, cy - wide * 0.4);
      }, { stroke: 'ink', w: 1.7 });
    }

    for (const [size, , at] of READINGS) s.text(size, at, 384, { anchor: 'middle' });
    const say = (string, at, up, start) => s.text(string, at, up, { size: 34, fill: 'paper', anchor: 'middle', alpha: move(t, start, 0.6) * on });
    say('978', 78, 154, 4.9);
    say('1,219', 182, 108, 6.9);
    say('202', 600, FLOOR - 12, 10.6);
    s.text('273 GB/s', 392, SEA - 13, { size: 22, fill: 'seal', alpha: move(t, 1.6, 0.8) * on });
  },
};
