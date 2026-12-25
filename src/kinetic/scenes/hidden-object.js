import { box, lerp, move, ring } from '../geometry.js';

/**
 * Four equal balls that knock without loss, worked out exactly from one knock to
 * the next. One is covered, and its place is then found from the other three
 * alone: whatever the balls do to each other, the point where all four balance
 * moves at one steady speed in one straight line. This is the idea of hiding a
 * whole object, not the paper's model.
 */
const R = 29;
const START = {
  at: [[551.6, 186.4], [547.6, 284.5], [78.3, 121.2], [356.4, 292.1]],
  v: [[-22.2, 13], [-30.4, -17.5], [33.6, 15.7], [-16.3, -22.9]],
};
const HIDDEN = 3;
const [SECONDS, COVERED, EVERY] = [15.8, 2.88, 0.36];
const PRINT = box(24, 24, 592, 352);

/** Every stretch between two knocks: when it starts, and where and how fast each ball is. */
export function roll({ at, v }, end) {
  let leg = { t: 0, at, v };
  const legs = [leg];
  for (;;) {
    let next = { wait: Infinity };
    for (const [i, j] of [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]) {
      // Two balls touch when the distance between them comes down to 2R.
      const [gap, drift] = [leg.at, leg.v].map((all) => all[j].map((c, n) => c - all[i][n]));
      const [a, b, c] = [drift[0] ** 2 + drift[1] ** 2, gap[0] * drift[0] + gap[1] * drift[1], gap[0] ** 2 + gap[1] ** 2 - 4 * R * R];
      const wait = (-b - Math.sqrt(b * b - a * c)) / a;
      if (b < 0 && wait > 1e-9 && wait < next.wait) next = { wait, i, j };
    }
    if (leg.t + next.wait > end) return legs;
    const { wait, i, j } = next;
    const met = leg.at.map((p, k) => p.map((c, n) => c + leg.v[k][n] * wait));
    // Equal balls swap the part of their speeds that points from one to the other.
    const line = met[j].map((c, n) => (c - met[i][n]) / (2 * R));
    const push = line.reduce((sum, c, n) => sum + c * (leg.v[j][n] - leg.v[i][n]), 0);
    leg = { t: leg.t + wait, who: [i, j], at: met, v: leg.v.map((u, k) => u.map((c, n) => c + (k === i ? push : k === j ? -push : 0) * line[n])) };
    legs.push(leg);
  }
}
const ballsAt = (legs, time) => {
  const { t, at, v } = legs.filter((leg) => leg.t <= time).at(-1);
  return at.map((p, k) => p.map((c, n) => c + v[k][n] * (time - t)));
};

/** Where all four balance, and so where the one we cannot see must be. */
export const balance = (time) => [0, 1].map((n) => START.at.reduce((sum, p, k) => sum + (p[n] + START.v[k][n] * time) / 4, 0));
export const missing = (seen, time) => balance(time).map((c, n) => 4 * c - seen.reduce((sum, p) => sum + p[n], 0));

/** A bank of mist, as the old prints have it: bars with round ends, one on another. */
const MIST = [[296, 408], [232, 436], [262, 478], [200, 424], [222, 462], [184, 372]].map(([a, b], k) => ({ a, b, y: 74 + 38 * k }));

export default {
  id: 'hidden-object',
  seconds: SECONDS,
  still: 10.9,
  beats: [
    { at: 0, say: 'Four equal balls roll and knock together.' },
    { at: 1.7, say: 'However they knock, the point where all four balance keeps to a straight line.' },
    { at: 3.2, say: 'Now mist comes down over one of them.' },
    { at: 5, say: 'A ball turns with nothing near it. Something we cannot see has pushed it.' },
    { at: 6.8, say: 'The other three have to balance with it, and that says where it is and where it went.' },
    { at: 11.8, say: 'The mist lifts, and there it is.' },
  ],

  setup() {
    // The balls' own time: it slows while the reader works out where the hidden one is.
    const clock = [0];
    for (let k = 1; k < SECONDS * 60; k += 1) {
      const t = k / 60;
      clock.push(clock[k - 1] + (move(t, 0.2, 0.6) - 0.86 * (move(t, 5.6, 0.8) - move(t, 8.4, 0.8)) - move(t, 12.2, 1.4)) / 60);
    }
    return { legs: roll(START, clock.at(-1)), clock };
  },

  draw(s, t, { legs, clock }) {
    // Knocks without loss run just as well backwards, which is how the loop closes.
    const frame = Math.min(t * 60, clock.length - 1);
    const now = lerp(clock[Math.floor(frame)], clock[Math.ceil(frame)], frame % 1) * (1 - move(t, 14, 1.7));
    const balls = ballsAt(legs, now);
    const over = move(t, 3.1, 1.2) - move(t, 11.8, 1.3);
    const found = move(t, 7.7, 0.4) * (1 - move(t, 13.8, 0.4));
    // The hidden ball's past is filled in up to now, and peels away again when the mist has gone.
    const [from, to] = [move(t, 12.3, 1.1), move(t, 8.1, 1)].map((p) => lerp(COVERED, now, p));

    const ball = (at) => {
      s.dot(at, R, 'ink', { stroke: 'paper', w: 3 });
      for (const [r, span] of [[0.8, 0.62], [0.64, 0.44], [0.48, 0.26]]) s.line(ring(at, R * r, 3.95 - span, 3.95 + span, 10), { stroke: 'paper', w: 1.7 });
    };
    /** Where a ball has been, every so often and at each knock, each print laid over the one before. */
    const trail = (k, stroke, where, from = 0, to = now) => {
      const times = legs.filter((leg) => leg.who?.includes(k)).map((leg) => leg.t);
      for (let when = 0; when < to; when += EVERY) times.push(when);
      for (const when of times.filter((v) => v >= from && v < to).sort((a, b) => a - b)) s.dot(where(ballsAt(legs, when), when), R, 'paper', { stroke, w: 1.4 });
    };

    s.wash(PRINT, [[0, 24], s.mix('paper', 'muted', 0.5)], [[0, 300], 'paper']);
    trail(HIDDEN, 'ink', (all) => all[HIDDEN]);
    ball(balls[HIDDEN]);
    if (over > 0) {
      const bars = MIST.map(({ a, b, y }, k) => {
        const out = (1 - over) * (k % 2 ? 460 : -460);
        return { y, a: a + out, b: b + out };
      });
      const bar = ({ a, b, y }, w, stroke) => s.line([[a, y], [b, y]], { w, stroke });
      s.group({ clip: PRINT }, () => {
        for (const one of bars) bar(one, 42, 'ink');
        for (const one of bars) bar(one, 38.4, 'paper');
        // Engraved with level strokes, each as long as the bar is at that height.
        for (const { a, b, y } of bars) s.lines([-16, -10.6, -5.2, 0.2, 5.6, 11, 16.4].map((d) => [[a - Math.sqrt(18 ** 2 - d * d), y + d], [b + Math.sqrt(18 ** 2 - d * d), y + d]]), { w: 1.1, cap: 'butt' });
      });
    }
    if (to > from) trail(HIDDEN, 'seal', (all, when) => missing(all.slice(0, 3), when), from, to);
    for (const k of [0, 1, 2]) trail(k, 'ink', (all) => all[k]);

    // The point where all four balance leaves prints too: evenly spaced, in one straight row.
    const pivot = balance(now);
    s.line([balance(0), pivot], { stroke: 'paper', w: 7 });
    s.dots(Array.from({ length: Math.floor(now / (2 * EVERY)) + 1 }, (_, k) => balance(2 * EVERY * k)), 1.8);
    const arms = move(t, 6.1, 0.8) * (1 - move(t, 11.3, 0.5));
    const arm = (at, p, stroke) => {
      s.line([pivot, at], { p, stroke: 'paper', w: 6, cap: 'butt' });
      s.line([pivot, at], { p, stroke, w: 2.2 });
    };
    for (const k of [0, 1, 2]) arm(balls[k], arms, 'ink');
    for (const k of [0, 1, 2]) ball(balls[k]);
    const where = missing(balls.slice(0, 3), now);
    s.dot(where, R, 'paper', { alpha: found * (1 - move(t, 13, 0.5)) });
    s.dot(where, R, null, { stroke: 'seal', w: 3.4, alpha: found });
    arm(where, arms * move(t, 7.1, 0.7), 'seal');
    s.dot(pivot, 6.5, 'ink', { stroke: 'paper', w: 2.4 });
  },
};
