import { W, clamp, curve } from '../geometry.js';

/**
 * Study II. Thirteen wave lines cut as an engraver cuts them: broad where a
 * line climbs and thin where it falls, so that weight alone makes the hollows.
 * Each runs a little behind the one above, which spreads the climbs apart and
 * gathers the falls. The middle line keeps one width, and the rest make room.
 */
const LINES = 13;
const MIDDLE = 6;

export default {
  id: 'study-wave',
  seconds: 15,
  still: 8.2,
  beats: [
    { at: 0, say: 'Thirteen lines cross the sheet, each a little ahead of the one above.' },
    { at: 5, say: 'The ink is broad where a line climbs and thin where it falls.' },
    { at: 10, say: 'One line keeps the same width all the way, and its neighbours make room for it.' },
  ],

  draw(s, t) {
    for (let j = 0; j < LINES; j += 1) {
      const from = j - MIDDLE;
      // Two and a half waves to the sheet, and one of them goes by in a loop.
      const phase = (x) => Math.PI * ((5 * x) / W - (2 * t) / 15) - 0.52 * from;
      const middle = (x) => Math.sin((Math.PI * clamp(x, 0, W)) / W) ** 2;
      const height = (x) => 200 + 22.4 * from + 5 * Math.sign(from) + (10 + 24 * middle(x)) * Math.sin(phase(x));
      const half = (x) => (from ? 1.1 + (7 + 6.5 * middle(x)) * ((1 - Math.cos(phase(x))) / 2) ** 1.3 : 4.2);
      const side = (sign) => curve((x) => [x, height(x) + sign * half(x)], -4, W + 4, 108);
      s.fill([...side(-1), ...side(1).reverse()], from ? 'ink' : 'muted');
    }
  },
};
