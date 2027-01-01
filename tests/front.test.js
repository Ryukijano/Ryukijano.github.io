// @vitest-environment node
/** What the front page seems to do, it does: the arms reach what they are sent to, and the things on the table have weight. */
import { describe, expect, it } from 'vitest';
import { solve } from '../src/front/arm.js';
import { LONG, SHORT } from '../src/front/arm-model.js';
import { Arm, go } from '../src/front/hands.js';
import { corners, makeBody, makeCradle, makeWorld, wall } from '../src/front/physics.js';
import { V } from '../src/front/ink.js';

const far = (a, b) => V.len(V.sub(a, b));

describe.each([['the long arms', LONG], ['the short arms of a narrow page', SHORT]])('%s', (_, size) => {
  it('have links that never change their length, and a hand that is where it was sent', () => {
    for (let x = 1.6; x <= 5.2; x += 0.6) for (let y = 0.4; y <= 3.4; y += 0.6) for (const swivel of [0, 0.7, 1.4]) {
      const tip = [x, y, 0.3];
      const pose = solve({ tip, aim: [0.3, -1, 0], swivel }, size);
      expect(far(pose.shoulder, pose.elbow)).toBeCloseTo(size.upper, 5);
      expect(far(pose.elbow, pose.wrist)).toBeCloseTo(size.fore, 5);
      expect(far(pose.wrist, pose.tip)).toBeCloseTo(size.hand, 5);
      if (!pose.short) expect(far(pose.tip, tip)).toBeLessThan(1e-9);
    }
  });
});

describe('a hand on its way', () => {
  it('arrives exactly, and has stopped', () => {
    const arm = new Arm(-1, [-7, 0, 0], LONG);
    arm.set([-4, 2, 0, 0, 0, 0.6]);
    arm.v = [3, -2, 0, 0.5, 0, 0];
    const way = go(arm, [-1, 0.8, 0.4, 0.2, null, 0.3], 0.5);
    way.next();
    let fastest = 0;
    for (let k = 0; k < 60; k += 1) { way.next(1 / 120); fastest = Math.max(fastest, Math.abs(arm.v[0])); }
    expect(arm.s.map((v) => Math.round(v * 1e6) / 1e6)).toEqual([-1, 0.8, 0.4, 0.2, 0, 0.3]);
    expect(arm.v.every((v) => v === 0)).toBe(true);
    expect(fastest).toBeGreaterThan(6);
  });
});

describe('the table', () => {
  it('keeps what is thrown about on it, and lets it come to rest', () => {
    const bodies = [-3, -1.5, 0, 1.5, 3].map((x) => Object.assign(makeBody({ w: 1.1, h: 1 }), { x, y: 0.5 }));
    const world = makeWorld(bodies);
    world.walls = [wall(-30, -5, -5, 40), wall(5, 30, -5, 40), wall(-30, 30, 5, 20)];
    const [thrown] = bodies;
    Object.assign(thrown, { mode: 'free', y: 2.5, vx: 20, vy: 6, w: 7 });
    let steps = 0;
    while (world.step(1 / 60) && steps < 900) steps += 1;
    expect(steps, 'it is still moving after 15 seconds').toBeLessThan(900);
    for (const b of bodies) for (const [x, y] of corners(b)) {
      expect(y, 'under the table').toBeGreaterThan(-0.05);
      expect(Math.abs(x), 'off its end').toBeLessThan(5.1);
    }
    expect(bodies.some((b) => b !== thrown && b.mode === 'rest'), 'it met nothing').toBe(true);
  });
});

describe('the cradle', () => {
  it('sends off at one end what comes in at the other', () => {
    const cradle = makeCradle({ balls: 5, long: 0.6 });
    cradle.w[0] = -3;
    let [moved, rest] = [0, 0];
    for (let k = 0; k < 120; k += 1) {
      cradle.step(1 / 120);
      if (cradle.t[4] > moved) [moved, rest] = [cradle.t[4], Math.max(...cradle.t.slice(1, 4).map(Math.abs))];
    }
    expect(moved).toBeGreaterThan(0.2);
    expect(rest).toBeLessThan(moved / 5);
    let steps = 0;
    while (cradle.step(1 / 60) && steps < 3000) steps += 1;
    expect(steps).toBeLessThan(3000);
  });
});
