// @vitest-environment node
/** How the music goes its own way and the scroll only opens it up, without a sound: a piece that writes down what it was asked for. */
import { describe, expect, it } from 'vitest';
import { PRINTS } from '../src/data/prints.js';
import { FILMS } from '../src/music/films.js';
import { conductor } from '../src/music/player.js';

function band({ swing } = {}) {
  const steps = [];
  const turns = [];
  const piece = { bpm: 120, swing, make: () => ({ step: (step, time, energy) => steps.push({ step, time, energy }), turn: (step, time, how) => turns.push({ step, time, ...how }) }) };
  const all = conductor(null, piece, null, 1);
  all.begin(0);
  return { all, steps, turns };
}

describe('the music', () => {
  it('lays down every sixteenth once, in order, and never ahead of what was asked', () => {
    const { all, steps } = band();
    for (let t = 0; t < 10; t += 0.07) all.upTo(t);
    expect(steps.map(({ step }) => step)).toEqual(steps.map((_, k) => k));
    steps.forEach(({ step, time }) => expect(time).toBeCloseTo(step * 0.125));
    expect(steps.at(-1).time).toBeLessThan(10);
  });

  it('goes on just the same when nobody scrolls, only calmer', () => {
    const [still, busy] = [band(), band()];
    for (let t = 0; t < 120; t += 2) {
      busy.all.turn(1, t);
      for (const { all } of [still, busy]) all.upTo(t + 2);
    }
    const score = ({ steps }) => steps.map(({ step, time }) => [step, time]);
    expect(score(still)).toEqual(score(busy));
    expect(still.all.energy).toBeLessThan(0.05);
    expect(busy.all.energy).toBeGreaterThan(0.8);
  });

  it('opens up over seconds and never at once, and never past its end', () => {
    const { all, steps } = band();
    for (let k = 0; k < 40; k++) all.turn(1, 0);
    all.upTo(60);
    steps.slice(1).forEach(({ energy }, k) => expect(Math.abs(energy - steps[k].energy)).toBeLessThan(0.05));
    expect(Math.max(...steps.map(({ energy }) => energy))).toBeLessThan(1);
  });

  it('answers a card on the next sixteenth, in time with the swing', () => {
    const { all, turns } = band({ swing: 0.2 });
    all.turn(1, 0.9);
    all.turn(-1, 1.01);
    expect(turns).toMatchObject([
      { step: 8, time: 1, dir: 1, count: 0 },
      { step: 9, dir: -1, count: 1 },
    ]);
    expect(turns[1].time).toBeCloseTo(9 * 0.125 + 0.025);
  });
});

describe('the pictures at /music', () => {
  it('are prints of the site, one time each, in their own shape', () => {
    expect(new Set(FILMS.map(([name]) => name)).size).toBe(FILMS.length);
    for (const [name, shape] of FILMS) expect(Math.abs(PRINTS[name].w / PRINTS[name].h - shape), name).toBeLessThan(0.002);
  });
});
