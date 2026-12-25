import { H, W, box, curve, lerp, move } from '../geometry.js';

/**
 * Grover's search over eight places, with its amplitudes worked out exactly.
 * Each post is one amplitude, measured from the line through the middle, and
 * the water stands at their mean. A round is two moves: the marked post turns
 * over, then every post changes places with its reflection in the water. The
 * chance of finding the marked place is the square of its amplitude.
 */
const PLACES = 8;
const ROUNDS = 3;
const ZERO = 212;
const TALL = 170;
const PITCH = 74;
const WIDE = 62;
const up = (amplitude) => ZERO - TALL * amplitude;
const mean = (amplitudes) => amplitudes.reduce((sum, a) => sum + a, 0) / PLACES;
const chance = (amplitude) => `${(100 * amplitude ** 2).toFixed(1)}%`;

// When each round begins, with time after it to read the number, and when it all goes back.
const BEGINS = [1.5, 5.6, 9.4];
const RESET = 15.6;
const SECONDS = 16.6;

export default {
  id: 'grover',
  seconds: SECONDS,
  still: 13.6,
  beats: [
    { at: 0, say: 'Eight places, all equally likely. One of them, in red, is the one we want.' },
    { at: 1.5, say: 'First the search turns the marked post upside down, and the average, the water, drops.' },
    { at: 3.1, say: 'Then every post changes places with its reflection. The one far below comes up far above.' },
    { at: 5.6, say: 'A second round lifts the chance of finding it from 78.1% to 94.5%.' },
    { at: 9.4, say: 'A third is one too many. The water is now so low that the marked post falls to 33.0%.' },
  ],
  knobs: [{ id: 'marked', label: 'Marked place', min: 1, max: PLACES, step: 1, value: 6 }],

  setup: ({ marked }) => {
    const stages = [Array(PLACES).fill(1 / Math.sqrt(PLACES))];
    for (let round = 0; round < ROUNDS; round += 1) {
      const turned = stages.at(-1).map((a, k) => (k === marked - 1 ? -a : a));
      stages.push(turned, turned.map((a) => 2 * mean(turned) - a));
    }
    return stages;
  },

  draw(s, t, stages, { marked }) {
    const wanted = marked - 1;
    const back = move(t, RESET, 1);
    let posts = stages[0];
    let mirrored = 0;
    for (let round = 0; round < ROUNDS; round += 1) {
      const turned = move(t, BEGINS[round], 1);
      const swapped = move(t, BEGINS[round] + 1.6, 1.1);
      if (turned > 0) {
        const [before, over, after] = stages.slice(2 * round);
        posts = posts.map((_, k) => lerp(lerp(before[k], over[k], turned), after[k], swapped));
        mirrored = move(t, BEGINS[round] + 0.9, 0.5) * (1 - swapped);
      }
    }
    posts = posts.map((a, k) => lerp(a, stages[0][k], back));

    // Neither move changes the mean without moving a post, so the level is
    // always the average of the eight as they are drawn.
    const level = mean(posts);
    const surface = up(level);
    const left = (k) => (W - PLACES * PITCH + PITCH - WIDE) / 2 + PITCH * k;
    const post = (k, from, to) => box(left(k), up(from), WIDE, up(to) - up(from));
    const stand = (ink, seal) => {
      posts.forEach((a, k) => s.fill(post(k, 0, a), k === wanted ? seal : ink));
      s.line([[-8, ZERO], [W + 8, ZERO]], { stroke: ink, w: 2.4 });
    };
    const number = (stage, y, fill, alpha) => s.text(chance(stages[stage][wanted]), left(wanted) + WIDE / 2, y - 10, { anchor: 'middle', fill, alpha });

    s.wash(box(-8, -40, W + 16, 130), [[0, 0], s.tint(0.3)], [[0, 84], 'paper']);
    // How high it stood after two rounds stays behind as the third pulls it down.
    const best = stages[4][wanted];
    const lost = move(t, BEGINS[2], 0.8) * (1 - back);
    s.fill(post(wanted, 0, best), s.mix('paper', 'seal', 0.17), { alpha: lost });
    number(4, up(best), 'muted', lost);
    stand('ink', 'seal');

    // Under the water the same posts, with light and dark the other way round.
    const water = box(-8, surface, W + 16, H + 60 - surface);
    s.group({ clip: water }, () => {
      s.wash(water, [[0, 200], 'ink'], [[0, H], s.tint(0.7)]);
      stand(s.tint(0.42), s.mix('seal', 'paper', 0.3));
      // The ripples drift two whole waves in a loop, so they join up at the end.
      const drift = (4 * Math.PI * t) / SECONDS;
      for (let k = 0; k < 9; k += 1) {
        const y = surface + 6 + 7 * k + 1.9 * k * k;
        const ripple = (x) => [x, y + 1.4 * Math.sin(x / (15 + 3 * k) + 2 * k + drift)];
        s.line(curve(ripple, -8, W + 8, 90), { stroke: 'paper', w: 1.2, alpha: 0.42 - 0.03 * k });
      }
    });

    // Pencilled in first: each post's reflection, as far past the water as it is short of it.
    posts.forEach((a, k) => s.line(post(k, level, 2 * level - a), { close: true, stroke: k === wanted ? 'muted' : 'paper', w: 1.6, alpha: mirrored }));

    number(0, up(stages[0][wanted]), 'seal', 1 - move(t, BEGINS[0], 0.4) + move(t, RESET + 0.6, 0.4));
    for (let round = 0; round < ROUNDS; round += 1) {
      const gone = move(t, BEGINS[round + 1] ?? RESET, 0.4);
      number(2 * round + 2, up(stages[2 * round + 2][wanted]), 'seal', move(t, BEGINS[round] + 2.6, 0.4) * (1 - gone));
    }
  },
};
