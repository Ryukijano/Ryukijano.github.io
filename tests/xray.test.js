// @vitest-environment node
/** The robot of the Xraybot page, moved by exact steps and without a picture (src/xray/moves.js). */
import { describe, expect, it } from 'vitest';
import { XRAY } from '../src/xray/words.js';
import { createMoves } from '../src/xray/moves.js';
import { build } from '../src/xray/robot.js';
import { V } from '../src/xray/ink.js';
import net from '../src/xray/weights.js';

const ink = { solid: (parts) => ({ data: new Float32Array(parts.reduce((s, { g }) => s + g.p.length / 3, 0) * 9), count: 0, main: 0 }), again() {} };
const robot = build(ink, net);
const STEP = 1 / 60;
const SIZES = [[784, 490], [390, 487]];
const start = ([w, h]) => { const moves = createMoves(robot, net); moves.begin(w, h); return moves; };
/** Seconds until it stands still. */
const rest = (moves) => { let n = 0; while (moves.step(STEP) && n < 600) n += 1; return n * STEP; };

const tips = (moves) => ['left', 'right'].map((side) => moves.made.spots[side].tip);
/** How near the forearms and hands of the two arms come to each other, in metres. */
const between = ({ made: { spots } }) => {
  const line = ({ elbow, wrist, tip }) => [...Array(21).keys()].map((k) => (k < 10 ? V.mix(elbow, wrist, k / 10) : V.mix(wrist, tip, (k - 10) / 10)));
  const [a, b] = [line(spots.left), line(spots.right)];
  return Math.min(...a.flatMap((p) => b.map((q) => V.len(V.sub(p, q)))));
};
/** Nearer than this, measured from the middle of one to the middle of the other, they touch. */
const NEAR = 0.06;
/** Places all over the picture, and always the same ones. */
const places = (count, [w, h]) => { let seed = 7; const any = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; return Array.from({ length: count }, () => [any() * w, any() * h]); };

describe.each(SIZES)('the robot on a picture of %i by %i', (w, h) => {
  it('comes to rest within two seconds wherever the lens is put, and then stands still', () => {
    const moves = start([w, h]);
    for (let y = 0.1; y < 1; y += 0.2) for (let x = 0.05; x < 1; x += 0.15) {
      moves.send('follow', x * w, y * h);
      expect(rest(moves), `${x}, ${y}`).toBeLessThan(2);
      const now = JSON.stringify([moves.lens, moves.reading().value]);
      expect(moves.step(STEP)).toBe(false);
      if (moves.reading().part !== 'computer') expect(JSON.stringify([moves.lens, moves.reading().value])).toBe(now);
    }
  });

  it('puts the lens on what each button names, with a hand at its rim', () => {
    const moves = start([w, h]);
    for (const name of Object.keys(XRAY.asks)) {
      moves.send(name);
      rest(moves);
      const { part, value } = moves.reading();
      expect(part).toBe(name);
      expect(XRAY.says[part](value)).not.toMatch(/NaN|undefined/);
      expect(moves.missing, name).toBeLessThan(0.015);
    }
  });

  it('never rests with one arm through the other, and never jumps', () => {
    const moves = start([w, h]);
    for (const place of places(150, [w, h])) {
      moves.send('follow', ...place);
      let was = tips(moves);
      for (let n = 0, on = true; on && n < 600; n += 1) {
        on = moves.step(STEP);
        const now = tips(moves);
        now.forEach((tip, j) => expect(V.len(V.sub(tip, was[j])), `a step towards ${place}`).toBeLessThan(0.15));
        was = now;
      }
      expect(between(moves), `at ${place}`).toBeGreaterThan(NEAR);
    }
  });

  it('moves from button to button without one hand through the other arm', () => {
    const moves = start([w, h]);
    const names = Object.keys(XRAY.asks);
    for (const from of names) for (const to of names) {
      moves.send(from);
      moves.settle();
      moves.send(to);
      for (let n = 0, on = from !== to; on && n < 600; n += 1) {
        on = moves.step(STEP);
        expect(between(moves), `from ${from} to ${to}, step ${n}`).toBeGreaterThan(NEAR);
      }
    }
  });

  it('says that the hand is at the rim only where it is', () => {
    const moves = start([w, h]);
    for (const place of places(150, [w, h])) {
      moves.send('follow', ...place);
      moves.settle();
      const { mode, arm } = moves.reading();
      if (mode !== 'hold') continue;
      const { s, cx, ey } = moves.eye;
      const [x, y, z] = tips(moves)[arm];
      const k = (s * 3.2) / (3.2 - z);
      const gap = Math.hypot(cx + k * x - moves.lens.x, ey - k * (y - 0.36) - moves.lens.y) - moves.lens.r;
      expect(gap / s, `at ${place}`).toBeLessThan(0.015);
    }
  });

  it('keeps its pose when the picture changes shape', () => {
    const moves = start([w, h]);
    moves.send('elbow');
    rest(moves);
    moves.camera(...SIZES.find(([other]) => other !== w));
    for (let n = 0, on = true, was = tips(moves); on && n < 600; n += 1) {
      on = moves.step(STEP);
      const now = tips(moves);
      now.forEach((tip, j) => expect(V.len(V.sub(tip, was[j]))).toBeLessThan(0.15));
      was = now;
    }
    expect(moves.reading().part).toBe('elbow');
  });

  it('does not pass the lens from arm to arm while it is swept across', () => {
    const moves = start([w, h]);
    for (const y of [0.2, 0.5, 0.8]) {
      moves.send('home');
      moves.settle();
      let [changes, was] = [0, null];
      for (let x = 0; x <= w; x += 5) {
        moves.send('follow', x, y * h);
        moves.step(STEP);
        const now = moves.modes.indexOf('hold');
        if (now >= 0 && was !== null && now !== was) changes += 1;
        if (now >= 0) was = now;
      }
      expect(changes, `at ${y}`).toBeLessThanOrEqual(1);
    }
  });
});

it('has as many numbers as its page says', () => {
  const count = net.w.flat(2).length + net.b.flat().length;
  expect(XRAY.scope).toContain(`${count} parameters`);
  expect(XRAY.start.value).toBe(count);
});

it('keeps four seconds of the angles on a fast screen, and counts every run of the network', () => {
  const moves = start(SIZES[0]);
  const runs = () => { moves.send('computer'); moves.settle(); return moves.reading().value; };
  const before = runs();
  for (let n = 0; n < 240 * 5; n += 1) { moves.send('follow', 300 + 90 * Math.sin(n / 90), 250); moves.step(1 / 240); }
  const { past, clock } = moves.reading();
  expect(clock - past.t[past.n % past.t.length]).toBeGreaterThan(4);
  expect(runs() - before).toBeGreaterThan(240 * 5 * 2);
});
