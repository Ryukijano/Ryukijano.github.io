import { heightAt, within } from './plan';

/**
 * What there is to stand on: the letters of a heading, one by one, and the top of a picture.
 * A cat has no business in front of words, so a stretch with any of them just above it is left out.
 */

const LETTERS = 'main :is(h1, h2), .texts__title, .hero__lede, .head__lede';
const TOPS = '.pick__figure, .plate__sheet, .optic__frame, .toy__canvas, .toy__sheet, .story img, .toy__shelves i';
const FEET = '.ink__sheet, .toy__shelves';
/** It keeps off what is about somebody's operation. */
const QUIET = /surg|operation|patient/i;
/** Room it needs over a ledge, in its own heights, and room to sit up. */
const ROOM = 1.6;
const SITS = 2;

const pen = document.createElement('canvas').getContext('2d');
const range = document.createRange();

/** The lines of a heading, each a row of letters with the height of its ink. */
function lettering(heading, down) {
  const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(heading);
  pen.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
  const words = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  const lines = [];
  while (words.nextNode()) {
    const { data } = words.currentNode;
    for (let i = 0; i < data.length; i += 1) {
      if (!data[i].trim()) continue;
      range.setStart(words.currentNode, i);
      range.setEnd(words.currentNode, i + 1);
      const box = range.getBoundingClientRect();
      if (!box.width) continue;
      const { fontBoundingBoxAscent, actualBoundingBoxAscent } = pen.measureText(data[i]);
      const top = box.top + down + fontBoundingBoxAscent - actualBoundingBoxAscent;
      const line = lines.at(-1);
      if (line && Math.abs(line.line - box.top) < box.height / 2) {
        // A gap between letters belongs to the one before.
        line.steps.at(-1)[1] = box.left;
        line.steps.push([box.left, box.right, top]);
      } else lines.push({ line: box.top, steps: [[box.left, box.right, top]] });
    }
  }
  return lines.map(({ line, steps }) => ({ line, steps, heading }));
}

/** Every line of words, and every control, between two heights of the window. */
function print(top, bottom) {
  const boxes = [];
  const add = (box) => box.width && box.bottom > top && box.top < bottom && boxes.push(box);
  const words = document.createTreeWalker(document.getElementById('root'), NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    if (!words.currentNode.data.trim() || words.currentNode.parentElement.closest('.cat')) continue;
    const near = words.currentNode.parentElement.getBoundingClientRect();
    if (near.bottom < top || near.top > bottom) continue;
    range.selectNodeContents(words.currentNode);
    [...range.getClientRects()].forEach(add);
  }
  document.querySelectorAll('main :is(button, input)').forEach((control) => add(control.getBoundingClientRect()));
  return boxes;
}

/** The ledges and the `words` of the page from `top` to `bottom`, which are heights of the window. What comes back is in heights of the page. */
export function gather(top, bottom, size) {
  const down = window.scrollY;
  const room = ROOM * size;
  const found = [];
  const seen = ({ top: t, bottom: b, width }) => width > size && b > top && t < bottom;
  for (const heading of document.querySelectorAll(LETTERS)) {
    if (!QUIET.test(heading.textContent) && seen(heading.getBoundingClientRect())) found.push(...lettering(heading, down));
  }
  const flat = (selector, edge) => {
    for (const thing of document.querySelectorAll(selector)) {
      const box = thing.getBoundingClientRect();
      if (seen(box) && !QUIET.test(thing.closest('li, figure')?.textContent)) found.push({ steps: [[Math.max(0, box.left), Math.min(document.documentElement.clientWidth, box.right), box[edge] + down]], thing, edge });
    }
  };
  flat(TOPS, 'top');
  flat(FEET, 'bottom');

  // The black shelf at the foot of every page, up to the cat that is asleep on it already.
  const asleep = document.querySelector('.ledge__cat')?.getBoundingClientRect();
  if (asleep) {
    const y = asleep.top + (asleep.height * 236) / 360 + down;
    found.push({ steps: [[0, asleep.left - size * 0.3, y]], thing: document.querySelector('.ledge'), night: true });
  }

  const taken = print(top - SITS * size, bottom);
  const ledges = found.flatMap(({ steps, line, ...rest }) => {
    const high = Math.min(...steps.map(([, , y]) => y)) - down;
    if (high < top || high > bottom) return [];
    const low = [];
    let free = [[steps[0][0], steps.at(-1)[1]]];
    for (const { left, right, top: t, bottom: b } of taken) {
      // Not the line itself, whose box is taller than its letters.
      if (b <= high - SITS * size || t >= high - 3 || Math.abs(t - line) < 2) continue;
      if (b <= high - room) {
        low.push([left - size * 0.7, right + size * 0.7]);
        continue;
      }
      free = free.flatMap(([l, r]) => [[l, Math.min(r, left - size * 0.8)], [Math.max(l, right + size * 0.8), r]].filter(([a, z]) => z - a > size));
    }
    return free.map(([l, r], i) => ({
      ...rest,
      low,
      id: `${Math.round(l)},${Math.round(high + down)},${i}`,
      steps: steps.filter(([a, z]) => z > l && a < r).map(([a, z, y]) => [Math.max(a, l), Math.min(z, r), y]),
    }));
  });
  return { ledges, words: taken.map((box) => [box.left, box.top + down, box.right, box.bottom + down]) };
}

/** Whether two ledges, found at different times, are the same one. */
export const same = (a, b) =>
  a && b && (a === b || (Math.abs(a.steps[0][2] - b.steps[0][2]) < 4 && a.steps[0][0] < b.steps.at(-1)[1] && b.steps[0][0] < a.steps.at(-1)[1]));

/** Where a ledge is on the page now: its left, its top and its bottom. */
export const mark = ({ heading, thing }) => {
  const box = (heading ?? thing).getBoundingClientRect();
  return [box.left, box.top + window.scrollY, box.bottom + window.scrollY];
};

/** The place to stand that is nearest to a point, a little to the cat's side of it. */
export function nearest([px, py], cat, { ledges, size }, beside = 1.15) {
  let best = null;
  for (const ledge of ledges) {
    if (ledge.night) continue;
    const x = within(ledge, px - Math.sign(px - cat.x) * beside * size, size * 0.6);
    const y = heightAt(ledge, x);
    const cost = Math.hypot(px - x, 1.3 * (py - y + size));
    if (!(best?.cost <= cost)) best = { x, y, ledge, cost };
  }
  return best;
}
