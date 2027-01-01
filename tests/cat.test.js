// @vitest-environment node
/** What the playground says of the cat: that it comes down where it meant to, and why it does not. */
import { describe, expect, it } from 'vitest';
import { PULL, fall, heightAt, search, think, within } from '../src/cat/plan.js';
import { FUTURES, SHELVES } from '../src/data/cat.js';

/** The shelves as they hang on a desktop and on a phone, over the floor of their box. */
const ROOMS = [
  { name: 'a desktop', wide: 1264, tall: 384, size: 50 },
  { name: 'a phone', wide: 358, tall: 272, size: 36 },
].map(({ wide, tall, ...room }) => ({
  ...room,
  ledges: [...SHELVES, [0, 1, 1]].map(([l, t, w], id) => ({ id, steps: [[l * wide, (l + w) * wide, t * tall]] })),
}));

const middle = (ledge) => {
  const x = (ledge.steps[0][0] + ledge.steps[0][1]) / 2;
  return { x, y: heightAt(ledge, x), ledge };
};
/** Every way from one shelf to another. */
const ways = (ledges) => ledges.slice(0, -1).flatMap((from) => ledges.slice(0, -1).filter((to) => to !== from).map((to) => [middle(from), middle(to)]));

/** Whether a jump, chosen with gravity at `pull` of what it is, comes down where the cat meant it to, or null if it found none worth making. */
function goes(from, goal, { ledges, size }, pull, many = 150, seed = 0.5) {
  const g = PULL * size;
  const [jump] = search(from, goal, { ledges, size, g: g * pull }, many, seed).chain;
  if (!jump) return null;
  const end = fall(jump, ledges, g);
  return Boolean(end) && end.ledge === jump.end.ledge && Math.abs(end.x - jump.end.x) < size;
}
const share = (room, pull, many) => {
  const tries = ways(room.ledges).flatMap(([from, to]) => [0.1, 0.5, 0.9].map((seed) => goes(from, to, room, pull, many, seed)));
  const made = tries.filter((hit) => hit !== null);
  return { made: made.length / tries.length, hit: made.filter(Boolean).length / made.length };
};

describe.each(ROOMS)('the cat, on $name', (room) => {
  const { ledges, size } = room;
  const g = PULL * size;

  it('comes down where it meant to whenever it has gravity right, and finds a jump as soon as it tries a few', () => {
    for (const many of FUTURES) expect(share(room, 1, many), `${many}`).toEqual({ made: many > 2 ? 1 : expect.any(Number), hit: 1 });
  });

  it('mostly misses when it has gravity wrong, either way', () => {
    for (const pull of [0.5, 0.6, 1.5]) expect(share(room, pull, 150).hit, `${pull}`).toBeLessThan(0.35);
  });

  it('is right again before long when it puts half of its error right after each jump', () => {
    let pull = 0.6;
    for (let n = 0; n < 6; n += 1) pull += (1 - pull) / 2;
    expect(share(room, pull, 150).hit).toBeGreaterThan(0.9);
  });

  it('finds a way from each shelf to every other, in three jumps at the most', () => {
    for (const [from, goal] of ways(ledges)) {
      let here = { ...from };
      let jumps = 0;
      while (here.ledge !== goal.ledge && jumps < 6) {
        const plan = think(here, goal, { ledges, size, g }, 54);
        here = { ...here, x: plan.x };
        here.y = heightAt(here.ledge, here.x);
        const { chain } = search(here, goal, { ledges, size, g }, 150, jumps / 7);
        expect(chain.length).toBeLessThanOrEqual(3);
        here = fall(chain[0], ledges, g);
        jumps += 1;
      }
      expect(jumps, `${from.ledge.id} to ${goal.ledge.id}`).toBeLessThanOrEqual(3);
    }
  });

  it('makes the best of all the jumps it tried, and each that follows starts where one before it ended', () => {
    const [[from, goal]] = ways(ledges);
    const { seen, chain, cost } = search(from, goal, { ledges, size, g }, 150);
    const ends = new Set(seen.flat().map(({ end }) => end).filter(Boolean));
    expect(seen[0]).toHaveLength(150);
    expect(cost).toBe(Math.min(...seen.flat().filter(({ end }) => end).map((jump) => jump.cost)));
    for (const jump of seen.slice(1).flat()) expect([...ends].some(({ x, y }) => x === jump.x && y === jump.y)).toBe(true);
    expect([chain[0].x, chain[0].y]).toEqual([from.x, from.y]);
  });
});

it('keeps off the ends of what it stands on, and stands in the middle of what is too small for that', () => {
  const ledge = { steps: [[10, 20, 5], [20, 60, 3]] };
  expect([within(ledge, 0, 8), within(ledge, 99, 8), within(ledge, 30, 8), within(ledge, 0, 400)]).toEqual([18, 52, 30, 35]);
  expect([heightAt(ledge, 12), heightAt(ledge, 21)]).toEqual([5, 3]);
});
