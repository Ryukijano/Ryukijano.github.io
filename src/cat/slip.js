import { SLIP } from '../data/cat';

/** Once a visit it says what it does without being asked, and after that whenever it is touched. */
let told = false;

/** The slip of paper beside the cat. */
export function createSlip(slip) {
  const [words, link] = slip.children;
  let left = 0;
  return {
    /** `count` is how many jumps it tried for its last one. `words` are the boxes on the page that it should not lie on. */
    show({ x, y, count, asked }, { size, words: taken, top }) {
      const explained = Boolean(document.getElementById('cat'));
      if (!asked && (told || explained)) return;
      const keys = window.matchMedia('(hover: hover)').matches ? SLIP.keys : '';
      words.textContent = `${count ? SLIP.did.replace('{count}', count) : SLIP.does} ${SLIP.can}${keys}. `;
      link.hidden = explained;
      slip.hidden = false;
      const wide = document.documentElement.clientWidth;
      const [w, h] = [slip.offsetWidth, slip.offsetHeight];
      const over = y - 2.1 * size - h;
      const spots = [
        [x + size * 1.2, y - h - size * 0.5],
        [x - size * 1.2 - w, y - h - size * 0.5],
        [x - w / 2, over],
      ].map(([l, t]) => [Math.max(12, Math.min(wide - w - 12, l)), Math.max(top + 8, t)]);
      const clear = spots.find(([l, t]) => (t === over || Math.abs(l + w / 2 - x) > w / 2 + size)
        && !taken.some((box) => box[0] < l + w && box[2] > l && box[1] < t + h && box[3] > t));
      if (!clear && !asked) slip.hidden = true;
      else {
        const [l, t] = clear ?? spots[2];
        slip.style.transform = `translate(${Math.round(l)}px, ${Math.round(t)}px)`;
        left = 9;
        told = true;
      }
    },
    /** Goes by itself, but not from under somebody's hand. */
    step(dt) {
      if (!slip.hidden && !slip.matches(':hover, :focus-within') && (left -= dt) < 0) slip.hidden = true;
    },
    hide() {
      slip.hidden = true;
    },
  };
}
