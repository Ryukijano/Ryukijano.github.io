import { between, clamp, curve, lerp, move, random } from '../geometry.js';

/**
 * A circuit from above, laid out like a dry garden, and one car that goes round
 * it four times. The first lap is a wobble, made of random waves. Between laps
 * a few lines of arithmetic walk round the line and send each point to where it
 * would bend the line least, but never off the track. The wobble goes first.
 * Cutting the corners comes later, and nobody has told the line to do it.
 */
const BENDS = [[210, 350], [280, 350], [347, 349], [415, 345], [483, 340], [547, 315], [593, 259], [598, 188], [568, 125], [510, 85], [440, 81], [376, 117], [347, 178], [307, 238], [227, 236], [197, 167], [202, 99], [151, 40], [75, 66], [51, 132], [45, 199], [45, 267], [72, 335], [145, 350]];
const STONE = [[407, 234], [411, 188], [443, 158], [486, 154], [520, 178], [529, 222], [513, 256], [466, 264], [420, 262]];
const N = 120;

/** A smooth way round that leans towards each bend in turn. */
const MIDDLE = curve((u) => {
  const n = BENDS.length;
  const k = Math.floor(u * n);
  const t = u * n - k;
  const pull = [(1 - t) ** 3, 3 * t ** 3 - 6 * t * t + 4, -3 * t ** 3 + 3 * t * t + 3 * t + 1, t ** 3];
  return [0, 1].map((i) => pull.reduce((sum, p, j) => sum + (p * BENDS[(k + j) % n][i]) / 6, 0));
}, 0, 1, N).slice(0, -1);
/** Which way is off the track, at each station round it. */
const OUT = MIDDLE.map((_, k) => {
  const [a, b] = [MIDDLE[(k + N - 1) % N], MIDDLE[(k + 1) % N]];
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[1] - a[1]) / long, (a[0] - b[0]) / long];
});
const place = (k, off) => MIDDLE[k % N].map((v, i) => v + off * OUT[k % N][i]);
const HALF = 33;
const ROOM = 20;

/** `rounds` times round the line, each point going `eager` times as far as it asks. */
function smooth(off, rounds, eager = 1) {
  const [x, y] = [0, 1].map((i) => off.map((v, k) => place(k, v)[i]));
  const best = (v, k) => (4 * (v[(k + N - 1) % N] + v[(k + 1) % N]) - v[(k + N - 2) % N] - v[(k + 2) % N]) / 6;
  for (let step = 0; step < rounds * N; step += 1) {
    const k = step % N;
    const [mx, my] = MIDDLE[k];
    const [ox, oy] = OUT[k];
    const wish = (best(x, k) - mx) * ox + (best(y, k) - my) * oy;
    off[k] = clamp(off[k] + eager * (wish - off[k]), -ROOM, ROOM);
    x[k] = mx + off[k] * ox;
    y[k] = my + off[k] * oy;
  }
  return off;
}

/** The line driven on each lap, as distances from the middle of the track. */
function practice() {
  const next = random(8);
  const waves = Array.from({ length: 9 }, (_, k) => [k + 9, 2 * Math.PI * next(), 4 + 6 * next()]);
  const first = MIDDLE.map((_, k) => ROOM * Math.tanh(waves.reduce((sum, [n, from, big]) => sum + big * Math.sin((2 * Math.PI * n * k) / N + from), 0) / 17));
  const second = smooth([...first], 8);
  const third = smooth([...second], 60);
  return [first, second, third, smooth([...third], 2000, 1.9)];
}
let laps;

/** A pen that goes round some points in one smooth line, through every halfway mark. */
const round = (points) => (pen) => {
  const half = points.map((p, k) => between(p, points[(k + 1) % points.length], 0.5));
  pen.moveTo(...half.at(-1));
  points.forEach((p, k) => pen.quadraticCurveTo(...p, ...half[k]));
  pen.closePath();
};
const EDGES = [HALF, -HALF].map((off) => MIDDLE.map((_, k) => place(k, off)));

const LAP = 3.1;
const START = 0.8;

export default {
  id: 'racing-line',
  seconds: 17,
  still: 15.6,
  beats: [
    { at: 0, say: 'A track from above, laid out like a dry garden, and one small car.' },
    { at: 1, say: 'On the first lap the line wanders from edge to edge.' },
    { at: 4.1, say: 'After each lap, every point of the line moves to where it bends the least.' },
    { at: 7.2, say: 'The wobble goes first, and the line keeps to the middle of the road.' },
    { at: 10.3, say: 'Then it finds the corners: wide, in close, and wide again.' },
  ],

  setup: () => (laps ??= practice()),

  draw(s, t, data) {
    const all = data.length;
    const x = clamp(t - START, 0, all * LAP + 0.5);
    const gone = (x < 0.5 ? x * x : x > all * LAP ? all * LAP - (all * LAP + 0.5 - x) ** 2 : x - 0.25) / LAP;
    const off = move(t, 15.8, 1.1);

    // Raked gravel: a shape again and again, each time a little less wide, in ink
    // and then in paper, so that only the edges are left. The stone is raked
    // round last and cuts across the rest. When the last lap closes, a ripple
    // runs out through all of it.
    const out = 9.5 * (t - 13.4);
    const rake = (shape, half, rings) => {
      for (let k = rings; k > 0; k -= 1) {
        s.shape(shape, { stroke: s.tint(0.52 - 0.022 * k + 0.45 * Math.exp(-((k - out) ** 2) / 3)), w: 2 * (half + 9 * k) + 1.4 });
        s.shape(shape, { stroke: 'paper', w: 2 * (half + 9 * k) - 1.4 });
      }
    };
    rake(round(MIDDLE), HALF, 12);
    s.shape(round(STONE), { stroke: 'paper', w: 47 });
    rake(round(STONE), 0, 2);
    s.shape(round(STONE), { fill: 'ink' });
    s.shape((pen) => {
      round(EDGES[0])(pen);
      round([...EDGES[1]].reverse())(pen);
    }, { fill: 'ink' });

    // The start, in chequers.
    s.group({ at: MIDDLE[3], turn: Math.atan2(OUT[3][0], -OUT[3][1]) }, () => s.shape((pen) => {
      for (let k = 0; k < 16; k += 1) if ((k + (k >> 3)) % 2) pen.rect(-7.5 + 7.5 * (k >> 3), -30 + 7.5 * (k % 8), 7.5, 7.5);
    }, { fill: 'paper' }));

    // Near the end of a lap the car is already making for the next line.
    const driven = (n, k) => {
      const [here, last] = [data[n][k % N], data[all - 1][k % N]];
      if (n === all - 1) return place(k, last);
      if (n === 0 && k < 8) return place(k, lerp(last, here, move(k, 0, 8)));
      return place(k, lerp(here, data[n + 1][k % N], move(k, N - 8, 8)));
    };
    const spot = (n, f) => between(driven(n, Math.floor(f)), driven(n, Math.floor(f) + 1), f - Math.floor(f));
    const trail = (n, upto, style) => s.shape((pen) => {
      pen.moveTo(...driven(n, 0));
      for (let k = 1; k < Math.floor(upto); k += 1) pen.quadraticCurveTo(...driven(n, k), ...spot(n, k + 0.5));
      pen.lineTo(...spot(n, upto));
    }, { alpha: 1 - off, ...style });
    for (let n = 0; n < all && gone > n; n += 1) {
      const upto = N * Math.min(1, gone - n);
      if (n < all - 1) trail(n, upto, { stroke: s.tint(lerp(0.05, n ? 0.6 : 0.3, clamp(2 * (gone - n - 1)))), w: 1.8 });
      else {
        trail(n, upto, { stroke: 'paper', w: 7.4 });
        trail(n, upto, { stroke: 'seal', w: 4.2 });
      }
    }

    const n = Math.min(all - 1, Math.floor(gone));
    const f = N * (gone - n);
    const [a, b] = [spot(n, f), spot(n, f + 0.5)];
    s.group({ at: a, turn: Math.atan2(b[1] - a[1], b[0] - a[0]), scale: 1.25 }, () => {
      s.shape((pen) => {
        for (const [wx, wy] of [[-10, -9], [-10, 5], [7, -8.5], [7, 4.5]]) pen.rect(wx - 4, wy, 8, 4);
      }, { fill: 'paper', stroke: 'ink', w: 1 });
      s.shape((pen) => {
        pen.moveTo(18, 0);
        pen.quadraticCurveTo(14, -3.5, 3, -5);
        pen.lineTo(-14, -5.5);
        pen.lineTo(-14, 5.5);
        pen.lineTo(3, 5);
        pen.quadraticCurveTo(14, 3.5, 18, 0);
      }, { fill: 'paper', stroke: 'ink', w: 1.2 });
      s.shape((pen) => pen.ellipse(-2, 0, 5, 3, 0, 0, 2 * Math.PI), { fill: 'ink' });
    });

    const say = (word, alpha) => {
      s.text(word, 470, 206, { size: 29, fill: 'paper', anchor: 'middle', alpha });
      s.text('lap', 470, 237, { size: 29, fill: 'paper', anchor: 'middle', alpha });
    };
    if (gone < all / 2) say('first', move(t, 0.8, 0.6) * (1 - move(t, 4.1, 0.6)));
    else say('last', move(t, 10.3, 0.6) * (1 - off));
  },
};
