// @vitest-environment node
/** One push of a wheel or a trackpad is one card of the feed, however long the trackpad goes on about it. */
import { describe, expect, it } from 'vitest';
import { follow, wheel } from '../src/lib/wheel.js';

/** Steps taken by a run of [milliseconds, pixels]. */
function steps(events, more = {}) {
  let taken = 0;
  let held = 0;
  const hear = wheel((way) => (taken += way));
  for (const [timeStamp, deltaY] of events) hear({ timeStamp, deltaY, deltaX: 0, deltaMode: 0, preventDefault: () => (held += 1), ...more });
  return { taken, held };
}

/** Two fingers, not quite steady, and then what the trackpad adds once they have left it. */
function flick(peak, start = 0) {
  const events = [0.05, 0.2, 0.5, 0.9, 0.6, 1, 0.7, 0.95].map((share, i) => [start + 16 * i, peak * share]);
  for (let t = start + 128, push = 0.9 * peak; push > 0.5; t += 16, push *= 0.955) {
    events.push([t, Math.max(1, Math.round(push * (0.92 + 0.16 * Math.sin(t))))]);
  }
  return events;
}
const notches = (count, apart, push = 100) => Array.from({ length: count }, (_, i) => [i * apart, push]);

describe('the wheel in the feed', () => {
  it('goes one card for one notch of a mouse, either way, and for one a slow mouse calls four pixels', () => {
    expect(steps([[0, 100]]).taken).toBe(1);
    expect(steps([[0, -120]]).taken).toBe(-1);
    expect(steps(notches(3, 300, 4)).taken).toBe(3);
    expect(steps([[0, 3]], { deltaMode: 1 }).taken).toBe(1);
  });

  it('goes one card for one flick of a trackpad, soft or hard, and hears a second one through the first', () => {
    for (const peak of [30, 80, 160, 400]) expect(steps(flick(peak)).taken, `${peak}px`).toBe(1);
    expect(steps([...flick(80).filter(([t]) => t < 500), ...flick(80, 500)]).taken).toBe(2);
  });

  it('turns round at once, however gently, but not for a finger that slips', () => {
    for (const back of [30, 60, 80]) {
      for (const when of [300, 400, 500]) {
        const there = flick(120).filter(([t]) => t < when);
        const again = flick(back, when).map(([t, push]) => [t, -push]);
        expect(steps([...there, ...again]).taken, `${back}px at ${when} ms`).toBe(0);
      }
    }
    expect(steps([[0, 30], [16, 40], [32, -2], [48, 35], [64, 20]]).taken).toBe(1);
  });

  it('keeps an even pace while a mouse wheel is rolled', () => {
    const { taken } = steps(notches(22, 90));
    expect(taken).toBeGreaterThanOrEqual(4);
    expect(taken).toBeLessThanOrEqual(6);
  });

  it('leaves a pinch and a sideways swipe to the browser', () => {
    expect(steps([[0, 100]], { ctrlKey: true })).toEqual({ taken: 0, held: 0 });
    expect(steps([[0, 10]], { deltaX: 60 })).toEqual({ taken: 0, held: 0 });
  });

  it('settles at the start of a push whether it is sideways', () => {
    const slant = [[6, 3], [10, 8], [12, 18], [10, 40], [6, 60], [4, 30]];
    let held = 0;
    let taken = 0;
    const hear = wheel(() => (taken += 1));
    slant.forEach(([deltaX, deltaY], i) => hear({ timeStamp: 16 * i, deltaX, deltaY, deltaMode: 0, preventDefault: () => (held += 1) }));
    expect({ held, taken }).toEqual({ held: 0, taken: 0 });
    slant.forEach(([deltaX, deltaY], i) => hear({ timeStamp: 1000 + 16 * i, deltaX: deltaY / 10, deltaY: deltaX + deltaY, deltaMode: 0, preventDefault: () => (held += 1) }));
    expect({ held, taken }).toEqual({ held: slant.length, taken: 1 });
  });

  it('takes the end of a push that it heard of late for what it is, and hears the next one', () => {
    const now = performance.now();
    const tail = flick(120, now).slice(8);
    follow(1);
    expect(steps(tail)).toEqual({ taken: 0, held: tail.length });
    follow(1);
    expect(steps([...tail, [now + 3000, 100]]).taken).toBe(1);
    follow(1);
    expect(steps([[now + 3000, 100]]).taken).toBe(1);
  });
});
