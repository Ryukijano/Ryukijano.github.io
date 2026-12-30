/**
 * Reads one moment of a drawing without printing it, and says what is wrong:
 * a coordinate that is not a number, lettering that runs off the sheet, is set
 * too small, or lands on other lettering.
 */
import { H, W } from '../src/kinetic/geometry.js';
import { makeSheet } from '../src/kinetic/sheet.js';
import { defaults, prepare } from './draw-svg.mjs';
import { letter } from './lettering.mjs';

const EDGE = 6;
const SMALLEST = 18;

export function proof(scene, t, { stock = 'light', knobs = defaults(scene) } = {}) {
  const problems = [];
  const words = [];
  const frames = [{ m: [1, 0, 0, 1, 0, 0], alpha: 1 }];
  let marks = 0;
  let points = 0;

  const put = (x, y) => {
    const [a, b, c, d, e, f] = frames.at(-1).m;
    return [a * x + c * y + e, b * x + d * y + f];
  };
  const number = (...values) => {
    points += 1;
    if (!values.every(Number.isFinite)) problems.push(`a coordinate is ${values.find((v) => !Number.isFinite(v))}`);
  };
  const pen = Object.fromEntries(
    ['moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'rect'].map((name) => [name, number]),
  );
  pen.arc = (x, y, r, from, to) => number(x, y, r, from, to);
  pen.ellipse = (x, y, rx, ry, turn, from, to) => number(x, y, rx, ry, turn, from, to);
  pen.closePath = () => {};
  const mark = (trace) => {
    marks += 1;
    trace(pen);
  };

  const s = makeSheet(
    {
      path: mark,
      wash: mark,
      splat: (...all) => mark(() => number(...all.slice(0, 5))),
      measure: (string, style) => letter(string, style).width,
      text(string, x, y, style) {
        marks += 1;
        number(x, y);
        const { width } = letter(string, style);
        const left = x - { start: 0, middle: width / 2, end: width }[style.anchor];
        const corners = [[left, y - 0.7 * style.size], [left + width, y - 0.7 * style.size], [left + width, y + 0.18 * style.size], [left, y + 0.18 * style.size]].map((p) => put(...p));
        const [xs, ys] = [0, 1].map((k) => corners.map((p) => p[k]));
        const drawn = (style.size * Math.hypot(...frames.at(-1).m.slice(0, 2)));
        if (drawn < SMALLEST - 0.01) problems.push(`“${string}” is set at ${drawn.toFixed(1)}, under ${SMALLEST}`);
        words.push({ string, alpha: frames.at(-1).alpha * style.alpha, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) });
      },
      open({ at, scale, turn, alpha, clip }) {
        if (clip) clip(pen);
        const [a, b, c, d, e, f] = frames.at(-1).m;
        const [u, v] = [scale * Math.cos(turn), scale * Math.sin(turn)];
        const [x, y] = put(...at);
        frames.push({ m: [a * u + c * v, b * u + d * v, c * u - a * v, d * u - b * v, x, y], alpha: frames.at(-1).alpha * alpha });
        number(e, f, x, y);
      },
      close: () => frames.pop(),
    },
    stock,
  );
  scene.draw(s, t, prepare(scene, knobs), knobs);

  const seen = words.filter((word) => word.alpha > 0.5);
  for (const word of seen) {
    if (word.x0 < EDGE || word.x1 > W - EDGE || word.y0 < EDGE || word.y1 > H - EDGE + 4) problems.push(`“${word.string}” runs off the sheet`);
  }
  seen.forEach((a, k) => {
    for (const b of seen.slice(k + 1)) {
      const wide = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
      const high = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      if (wide > 1 && high > 1) problems.push(`“${a.string}” lands on “${b.string}”`);
    }
  });
  if (frames.length !== 1) problems.push('a group was left open');
  return { problems: [...new Set(problems)], marks, points, words: seen };
}

/** Every distinct problem over the whole loop, with when it first shows. */
export function proofAll(scene, options = {}) {
  const found = new Map();
  let [marks, points] = [0, 0];
  for (let k = 0; k <= 120; k += 1) {
    const t = (scene.seconds * k) / 120;
    const page = proof(scene, t, options);
    marks = Math.max(marks, page.marks);
    points = Math.max(points, page.points);
    for (const problem of page.problems) if (!found.has(problem)) found.set(problem, t);
  }
  return { problems: [...found].map(([problem, t]) => `${t.toFixed(2)}s: ${problem}`), marks, points };
}
