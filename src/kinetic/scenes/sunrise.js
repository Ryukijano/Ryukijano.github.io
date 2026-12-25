import { curve, move } from '../geometry.js';

/**
 * The example on the Tools page, which shows the body of `draw` and lets the
 * reader rewrite it. Keep it short, and its lines under 66 characters.
 */
export default {
  id: 'sunrise',
  seconds: 10,
  still: 5.5,
  beats: [
    { at: 0, say: 'The sea before dawn.' },
    { at: 1, say: 'The sun comes up behind it.' },
    { at: 6.5, say: 'And goes down again, so that the loop can close.' },
  ],

  draw(s, t) {
    const turn = (t / 10) * 2 * Math.PI;
    const up = move(t, 1, 3.5) * (1 - move(t, 6.5, 3.5));

    s.dot([320, 330 - 150 * up], 110, 'seal');

    for (let y = 205; y < 410; y += 17) {
      const sea = (x) => [x, y + 7 * Math.sin(x / 47 + y + turn)];
      const wave = curve(sea, 0, 640);
      s.fill([...wave, [640, 400], [0, 400]], 'paper');
      s.line(wave, { w: 3 });
    }
  },
};
