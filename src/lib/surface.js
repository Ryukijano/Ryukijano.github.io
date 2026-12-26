/**
 * A distance-five rotated surface code, bit-flip errors only.
 *
 * Twenty-five data qubits on a grid. Twelve Z checks each report the parity of
 * the qubits they touch: eight squares and four half-discs on the top and
 * bottom edges. A chain of flips that runs from the left side to the right
 * lights nothing and flips the stored bit.
 */
export const D = 5;

export const CHECKS = [];
for (let r = -1; r < D; r += 1) {
  for (let c = 0; c < D - 1; c += 1) {
    if ((r + c) % 2 !== 0) continue;
    const qubits = [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]]
      .filter(([y]) => y >= 0 && y < D)
      .map(([y, x]) => y * D + x);
    CHECKS.push({ at: [r, c], qubits });
  }
}

const SIDE = CHECKS.length;
/** Which checks each qubit joins; an open end is the boundary. */
const joins = [...Array(D * D)].map((_, q) => {
  const ends = CHECKS.flatMap((check, i) => (check.qubits.includes(q) ? [i] : []));
  while (ends.length < 2) ends.push(SIDE);
  return ends;
});

/** Shortest chain of qubits from every check to every other and to a side. */
const chains = CHECKS.map((_, start) => {
  const found = Array(SIDE + 1).fill(null);
  found[start] = [];
  const queue = [start];
  while (queue.length) {
    const here = queue.shift();
    if (here === SIDE) continue; // a chain ends at the boundary, never crosses it
    joins.forEach((ends, q) => {
      if (!ends.includes(here)) return;
      const next = ends[0] === here ? ends[1] : ends[0];
      if (found[next]) return;
      found[next] = [...found[here], q];
      queue.push(next);
    });
  }
  return found;
});

export function toggle(set, q) {
  const next = new Set(set);
  if (!next.delete(q)) next.add(q);
  return next;
}

export const syndrome = (errors) =>
  CHECKS.flatMap((check, i) => (check.qubits.filter((q) => errors.has(q)).length % 2 ? [i] : []));

/** Exact minimum-weight matching of the lit checks to each other or a side. */
export function decode(lit) {
  const best = new Map([[0, { cost: 0, picks: [] }]]);
  const solve = (left) => {
    if (best.has(left)) return best.get(left);
    const i = 31 - Math.clz32(left);
    const rest = left & ~(1 << i);
    let win = null;
    const offer = (sub, chain) => {
      const cost = sub.cost + chain.length;
      if (!win || cost < win.cost) win = { cost, picks: [...sub.picks, chain] };
    };
    offer(solve(rest), chains[lit[i]][SIDE]);
    for (let j = 0; j < i; j += 1) {
      if (rest & (1 << j)) offer(solve(rest & ~(1 << j)), chains[lit[i]][lit[j]]);
    }
    best.set(left, win);
    return win;
  };
  return solve((1 << lit.length) - 1).picks.flat().reduce(toggle, new Set());
}

/** After correction, an odd number of flips down any column means a lost bit. */
export function isLogicalError(errors, fix) {
  let parity = 0;
  for (let q = 0; q < D * D; q += D) parity ^= Number(errors.has(q)) ^ Number(fix.has(q));
  return parity === 1;
}

export const disturb = (p) => new Set([...Array(D * D).keys()].filter(() => Math.random() < p));
