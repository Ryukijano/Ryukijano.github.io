/**
 * A drawing as a finished plate: the figure with its name, the step it has got
 * to, its caption and its scope printed round it. A frame or a film leaves the
 * site without the page that explains it, so what it may claim goes with it.
 *
 * The studio, the link cards and the films all print the same plates.
 */
import { H, W } from './geometry.js';

/**
 * Where things go on each sheet, in its own pixels. `figure` is [x, y, width];
 * a paragraph is [x, y, width, size], where `scope` stands on its y and the rest
 * hang from it; `by` and `address` are [x, y, size], and `by` ends at its x.
 */
export const FORMATS = {
  '16:9': {
    size: [1920, 1080],
    figure: [72, 72, 1248],
    name: [1392, 64, 456, 60],
    caption: [1392, 0, 456, 33],
    scope: [1392, 852, 456, 21],
    say: [72, 930, 1248, 42],
    by: [1848, 966, 30],
    address: [1848, 1010, 22],
  },
  '1:1': {
    size: [1080, 1080],
    figure: [0, 0, 1080],
    say: [60, 746, 960, 40],
    name: [60, 872, 660, 36],
    scope: [60, 1000, 960, 20],
    by: [1020, 908, 26],
    address: [60, 1044, 20],
  },
  '4:5': {
    size: [1080, 1350],
    figure: [0, 0, 1080],
    say: [60, 752, 960, 42],
    name: [60, 926, 960, 50],
    caption: [60, 0, 960, 30],
    scope: [60, 1244, 960, 21],
    by: [1020, 1302, 28],
    address: [60, 1302, 22],
  },
  // The apps lay their buttons over the bottom fifth of a tall sheet.
  '9:16': {
    size: [1080, 1920],
    by: [1020, 190, 32],
    address: [60, 190, 25],
    name: [60, 252, 960, 92],
    figure: [0, 430, 1080],
    say: [60, 1168, 900, 54],
    scope: [60, 1546, 900, 24],
  },
};

/**
 * Sets `text` in as few lines as `width` allows, then draws them in until they
 * are about as long as each other, so that no word is left on a line alone.
 */
function lines(s, text, width, style) {
  const fill = (limit) => {
    const all = [];
    for (const word of text.split(' ')) {
      const longer = all.length ? `${all.at(-1)} ${word}` : word;
      if (all.length && s.measure(longer, style) <= limit) all[all.length - 1] = longer;
      else all.push(word);
    }
    return all;
  };
  const least = fill(width).length;
  let [narrow, wide] = [width / 2, width];
  while (least > 1 && wide - narrow > 8) {
    const middle = (narrow + wide) / 2;
    if (fill(middle).length > least) narrow = middle;
    else wide = middle;
  }
  return fill(wide);
}

/** A paragraph hung from its top at `y`, or stood on it. Returns where it ends. */
export function paragraph(s, text, [x, y, width, size], { lead = 1.35, stand = false, ...style } = {}) {
  const all = lines(s, text, width, { size, ...style });
  const top = stand ? y - (all.length - 1) * size * lead : y + size;
  all.forEach((line, k) => s.text(line, x, top + k * size * lead, { size, ...style }));
  return stand ? top - size : top + (all.length - 1) * size * lead;
}

/**
 * Prints one moment of a drawing as a plate. `words` are its entry in
 * `src/data/drawings.js`, and `address` is where the reader can find it.
 */
export function printPlate(s, { scene, t, data, knobs }, { format, words, address }) {
  const { size, figure: [x, y, wide], name, caption, scope, say, by, address: place } = FORMATS[format];
  const scale = wide / W;
  const bottom = y + H * scale;

  s.group({ at: [x, y], scale, clip: [[0, 0], [W, 0], [W, H], [0, H]] }, () => scene.draw(s, t, data, knobs));

  // The ruled margin of the page, with the place the drawing has got to.
  const [from, to, rule] = [say[0], say[0] + (x ? wide : size[0] - 2 * say[0]), bottom + 34];
  const at = (moment) => from + (moment / scene.seconds) * (to - from);
  s.line([[from, rule], [to, rule]], { stroke: 'faint', w: 2, cap: 'butt' });
  s.line([[from, rule], [at(t), rule]], { stroke: 'ink', w: 4, cap: 'butt' });
  for (const { at: moment } of scene.beats.slice(1)) s.line([[at(moment), rule - 10], [at(moment), rule + 10]], { stroke: 'muted', w: 2, cap: 'butt' });
  s.fill([[-9, -9], [9, -9], [9, 9], [-9, 9]].map(([u, v]) => [at(t) + u, rule + v]), 'ink');

  const beat = scene.beats.findLast(({ at: moment }) => moment <= t);
  paragraph(s, beat.say, say, { face: 'serif' });

  const end = paragraph(s, words.name, name, { face: 'serif', weight: 600, lead: 1.08 });
  if (caption) paragraph(s, words.caption, [caption[0], end + caption[3], caption[2], caption[3]], { face: 'serif' });
  paragraph(s, words.scope, scope, { face: 'sans', italic: true, fill: 'muted', stand: true });
  s.text(address, place[0], place[1], { size: place[2], face: 'sans', fill: 'muted', anchor: place[0] === by[0] ? 'end' : 'start' });
  sign(s, by);
}

/** The name and the seal, as at the top of every page. */
export function sign(s, [x, y, size]) {
  const side = 1.3 * size;
  s.text('Gyanateet Dutta', x - side - size / 2, y, { size, face: 'serif', weight: 600, anchor: 'end' });
  s.fill([[0, 0], [side, 0], [side, side], [0, side]].map(([u, v]) => [x - side + u, y - size + v]), 'seal');
  s.text('G', x - side / 2, y - size * 0.06, { size: 0.86 * size, face: 'serif', weight: 600, fill: 'paper', anchor: 'middle' });
}
