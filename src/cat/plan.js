/**
 * How the cat decides. It has a model of the page (where there is something to stand on, and
 * how a thing in the air falls) and it runs its jumps through that before it makes one. The
 * best of them are looked at again from where they would land, and again from there, so what
 * it holds is a tree of futures that share their beginnings. All lengths are in pixels, y
 * goes down, and `size` is the cat's height at the shoulder.
 */

/** In cat heights, a second at a time. The fastest jump takes it five and a half of itself up. */
export const PULL = 55;
export const SPRING = 24.5;
export const WALK = 3.2;
/** Seconds it takes to get ready for a jump. */
const READY = 0.5;
/** How many of the futures it has seen it goes on from. */
const KEPT = 9;
/** Worse than any way round. */
const LOST = 30;

export const heightAt = ({ steps }, x) => (steps.find(([, end]) => x <= end) ?? steps.at(-1))[2];
const width = ({ steps }) => [steps[0][0], steps.at(-1)[1]];
export const within = (ledge, x, inset = 0) => {
  const [l, r] = width(ledge);
  return Math.max(l + Math.min(inset, (r - l) / 2), Math.min(r - Math.min(inset, (r - l) / 2), x));
};

/** Where something let go at (x, y) with (vx, vy) first comes down on a ledge, or nothing if it meets none. */
export function fall({ x, y, vx, vy, through }, ledges, g) {
  let first = null;
  for (const ledge of ledges) {
    if (ledge === through) continue;
    for (const [l, r, top] of ledge.steps) {
      const under = vy * vy + 2 * g * (top - y);
      if (under < 0) continue;
      const t = (Math.sqrt(under) - vy) / g;
      const at = x + vx * t;
      if (t > 0.02 && at >= l && at <= r && !(first?.t <= t)) first = { t, x: at, y: top, ledge };
    }
  }
  return first;
}

/** Seconds from here to the goal as the crow flies. Too short, never too long by much. */
const left = ({ x, y, ledge }, goal, size) =>
  ledge === goal.ledge
    ? Math.abs(x - goal.x) / (WALK * size)
    : READY + (Math.abs(x - goal.x) + 1.2 * Math.abs(y - goal.y)) / (9 * size);

/**
 * `many` jumps from one place, each with where it ends, most of them towards the goal. They are spread evenly over
 * every strength and slant it has, by the two numbers that fill a square with the fewest gaps.
 */
function jumps(from, goal, { ledges, size, g }, many, seed) {
  const way = Math.sign(goal.x - from.x) || 1;
  return Array.from({ length: many }, (_, i) => {
    const [u, v] = [(seed + i * 0.7548776662) % 1, (seed + i * 0.569840291) % 1];
    const slant = (u * 1.35 - 0.32) * way * 1.35;
    const push = SPRING * size * Math.sqrt(0.1 + 0.9 * v);
    const jump = {
      from,
      x: from.x,
      y: from.y,
      vx: Math.sin(slant) * push,
      vy: -Math.cos(slant) * push,
      // Going down, it may also hop off the front of what it stands on.
      through: goal.y > from.y + 0.3 * size && i % 2 ? from.ledge : null,
    };
    const end = fall(jump, ledges, g);
    jump.t = end?.t ?? 1.1;
    jump.end = end;
    jump.cost = from.cost + READY + jump.t + (end ? left(end, goal, size) : LOST);
    return jump;
  });
}

/** Three jumps deep from one spot. `seen` is every jump it tried, and `best` the chain it would take. */
export function search(from, goal, world, many, seed = 0.5) {
  const start = { ...from, cost: 0 };
  const seen = [];
  let best = null;
  let front = [start];
  for (let deep = 0; deep < 3 && front.length; deep += 1) {
    const tried = front.flatMap((spot, i) => jumps(spot, goal, world, deep ? Math.ceil(many / 7) : many, seed + i * 0.137));
    seen.push(tried);
    tried.sort((a, b) => a.cost - b.cost);
    if (tried[0].end && tried[0].cost < (best?.cost ?? LOST)) [best] = tried;
    const places = new Set();
    front = tried
      .filter(({ end }) => {
        const place = end && end.ledge !== goal.ledge && `${end.ledge.id} ${Math.round(end.x / (2 * world.size))}`;
        return place && !places.has(place) && places.add(place) && places.size <= KEPT;
      })
      .map((jump) => ({ ...jump.end, cost: jump.cost - left(jump.end, goal, world.size), jump }));
  }
  const chain = [];
  for (let jump = best; jump; jump = jump.from.jump) chain.unshift(jump);
  return { seen, chain, cost: best?.cost ?? LOST };
}

/** Where on its own ledge to set off from, whether to go at all, or to walk. */
export function think(cat, goal, world, many) {
  const { ledge } = cat;
  const pace = WALK * world.size;
  const walk = ledge === goal.ledge ? Math.abs(goal.x - cat.x) / pace : LOST;
  const way = Math.sign(goal.x - cat.x);
  const spots = [cat.x, goal.x, cat.x + way * 3 * world.size, cat.x + way * 7 * world.size, width(ledge)[way > 0 ? 1 : 0]];
  let best = { cost: walk, x: goal.x, jump: false };
  for (const spot of new Set(spots.map((x) => Math.round(within(ledge, x, world.size / 2))))) {
    const { cost, chain } = search({ x: spot, y: heightAt(ledge, spot), ledge }, goal, world, many);
    const total = cost + Math.abs(spot - cat.x) / pace;
    // Setting off from somewhere else has to be worth it.
    if (chain.length && total < best.cost - 0.05) best = { cost: total, x: spot, jump: true };
  }
  return best.cost < LOST ? best : null;
}
