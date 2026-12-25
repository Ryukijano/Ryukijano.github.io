import { H, W, box, clamp, curve, lerp, move } from '../geometry.js';

/**
 * Burgers' equation, u_t + u u_x = v u_xx with v = 0.01/π, from the swell
 * u = −sin(πx). The height of the water is u and the sheet runs from x = −1 to
 * 1, both to scale. This is the exact solution, by the Cole–Hopf transform: the
 * wave at (x, t) is an average of the first swell, weighed by where the water
 * now at x can have come from.
 */
const NU = 0.01 / Math.PI;
const FROM = curve((y) => y, -2, 2, 800);
const FIRST = FROM.map((y) => -Math.sin(Math.PI * y));
const PULL = FROM.map((y) => -Math.cos(Math.PI * y) / (2 * Math.PI * NU));

function wave(x, t) {
  if (t <= 0) return -Math.sin(Math.PI * x);
  // The weights are far too large to write down, so the biggest is taken as 1.
  const power = (k) => PULL[k] - (x - FROM[k]) ** 2 / (4 * NU * t);
  let [sum, all, most] = [0, 0, -Infinity];
  for (let k = 0; k < FROM.length; k += 1) most = Math.max(most, power(k));
  for (let k = 0; k < FROM.length; k += 1) {
    const weight = Math.exp(power(k) - most);
    sum += weight * FIRST[k];
    all += weight;
  }
  return sum / all;
}

// The slope in the middle is steepest, at −152, when t is 0.5105.
const STEEPEST = 0.5105;
const MOMENTS = 26;
// Places to look, crowded round the middle. The right half is the left, turned.
const PLACES = curve((k) => -(0.06 * k + 0.94 * k * k), 1, 0, 50);
const across = (x) => W / 2 + (W / 2) * x;
const up = (u) => 206 - 150 * u;
const sea = (t) => {
  const left = PLACES.map((x) => [x, wave(x, t)]);
  return [...left, ...left.slice(0, -1).reverse().map(([x, u]) => [-x, -u])].map(([x, u]) => [across(x), up(u)]);
};
const slope = (t) => wave(1e-4, t) / 1e-4;

/** The moments left behind, and where a boat adrift would be at each of them. */
function flow() {
  const dt = STEEPEST / MOMENTS;
  const past = Array.from({ length: MOMENTS + 1 }, (_, k) => sea(k * dt));
  const boat = [-0.57];
  for (let k = 0; k < MOMENTS; k += 1) {
    const half = boat[k] + (dt / 2) * wave(boat[k], k * dt);
    boat.push(boat[k] + dt * wave(half, (k + 0.5) * dt));
  }
  return { past, boat };
}
let tide; // Nothing here can be turned by hand, so one reckoning does.

/** The parts of a line left behind that are now in the air, and under water. */
function part(line, now) {
  const runs = [];
  let under = null;
  line.forEach((point, k) => {
    const gap = point[1] - now[k][1];
    const side = Math.abs(gap) < 0.05 ? under : gap > 0;
    if (side !== under || !k) runs.push({ under: side, points: k ? [line[k - 1]] : [] });
    under = side;
    runs.at(-1).points.push(point);
  });
  return runs;
}

export default {
  id: 'burgers',
  seconds: 15,
  still: 11.5,
  beats: [
    { at: 0, say: 'A swell at sea. In this equation the height of the water is also its speed.' },
    { at: 1, say: 'So the crest runs to the right, the trough runs to the left, and the middle leans.' },
    { at: 8.6, say: 'It ends as a wall, 48 times steeper than the swell it came from.' },
    { at: 11.2, say: 'The answer is exact, so a network that learns the flow can be checked against it.' },
  ],

  setup: () => (tide ??= flow()),

  draw(s, t, { past, boat }) {
    const gone = clamp((t - 0.8) / 8.4) * (1 - move(t, 13.2, 1.5));
    const now = sea(gone * STEEPEST);
    s.wash(box(0, 0, W, 260), [[0, 0], s.tint(0.42)], [[0, 230], 'paper']);
    s.fill([[0, H], ...now, [W, H]], 'ink');

    // Earlier moments are ink against the sky and paper under the water.
    past.forEach((line, k) => {
      if (k >= gone * MOMENTS) return;
      for (const { under, points } of part(line, now)) s.line(points, { stroke: s.tint(under ? 0.42 : 0.62), w: 1 });
    });
    s.line(now, { w: 2.6 });
    const steep = slope(gone * STEEPEST) / slope(0);
    const wall = move(steep, 6, 30);
    s.line(now.filter(([x]) => Math.abs(x - W / 2) < 4.2), { stroke: 'seal', w: 3.2, alpha: wall });

    const k = Math.min(MOMENTS - 1, Math.floor(gone * MOMENTS));
    const x = lerp(boat[k], boat[k + 1], gone * MOMENTS - k);
    const lift = (dx) => up(wave(x + dx, gone * STEEPEST));
    s.group({ at: [across(x), lift(0)], turn: Math.atan2(lift(0.02) - lift(-0.04), 0.06 * (W / 2)) }, () => {
      s.shape((pen) => {
        pen.moveTo(-25, -9.5);
        pen.quadraticCurveTo(-4, 9, 31, -15);
        pen.quadraticCurveTo(4, -4.5, -25, -9.5);
      }, { fill: 'ink' });
      // Four rowers, leaning into it.
      const seats = [-14, -7.5, -1, 5.5];
      s.lines(seats.map((at) => [[at, -7.5 - at * 0.05], [at - 2.6, -13]]), { w: 2.8 });
      s.dots(seats.map((at) => [at - 1.7, -16.2]), 1.9);
    });

    s.text(`${steep.toFixed(0)}× steeper`, W / 2 + 22, 142, { size: 26, fill: 'seal', alpha: wall });
  },
};
