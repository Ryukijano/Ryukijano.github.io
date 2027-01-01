/**
 * The powers of 2, divided by 143, with only what is left over kept, and woven in rows.
 * The list repeats. Where the cloth is as wide as the repeat its stripes hang straight,
 * and that width gives both factors of 143.
 */
import { MOST, START } from '../data/factor';
import { stage } from './stage';

export const N = 143;
export const BASE = 2;
/** The thread to hang straight is the 1s. It begins this many short of where the list does, to stand clear of the edge. */
const LEAD = 24;

/** What BASE to the k leaves when divided by N. */
export const left = (k) => {
  let v = 1;
  for (let i = 0; i < k; i += 1) v = (v * BASE) % N;
  return v;
};

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** How far along the list the next 1 comes. */
export const REPEAT = (() => {
  let k = 1;
  while (left(k) !== 1) k += 1;
  return k;
})();

/** Half way to the repeat, what is left there, and the factors its neighbours share with N. */
export const HALF = REPEAT / 2;
export const MIDDLE = left(HALF);
export const FACTORS = [gcd(MIDDLE - 1, N), gcd(MIDDLE + 1, N)];

const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** What can be read off a cloth so many threads wide. */
export function reading(w) {
  if (w === REPEAT) {
    return `Straight. It repeats every ${REPEAT}. Multiply half that many twos, divide by ${N}, and ${MIDDLE} is left. Its neighbours are the factors: ${FACTORS[0]}\u00a0×\u00a0${FACTORS[1]}\u00a0=\u00a0${N}.`;
  }
  const down = Math.round(REPEAT / w);
  const aside = REPEAT - down * w;
  if (!aside) return `The red lines up, but only in every ${{ 2: 'second', 3: 'third', 4: 'fourth' }[down]} row. Go wider, until it’s in all of them.`;
  return `From one red to the next is ${many(down, 'row')} down and ${Math.abs(aside)} to the ${aside > 0 ? 'right' : 'left'}.`;
}

/** `report` hears what can be read off it. */
export function weave(canvas, report, start = START) {
  const small = document.createElement('canvas');
  let width = start;
  let view = null;

  function draw() {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!view || !w || !h) return;
    const { ctx } = view;
    const thread = w / MOST;
    const rows = Math.ceil(h / thread);
    Object.assign(small, { width, height: rows });
    const s = small.getContext('2d');
    const [ink, seal] = [view.ink(), view.colour('seal')];
    let v = left(LEAD);
    for (let k = 0; k < width * rows; k += 1) {
      s.fillStyle = v === 1 ? seal : ink;
      s.globalAlpha = v === 1 ? 1 : 0.05 + 0.95 * (v / N);
      s.fillRect(k % width, Math.floor(k / width), 1, 1);
      v = (v * BASE) % N;
    }
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, width * thread, rows * thread);
    ctx.fillStyle = ink;
    ctx.fillRect(width * thread, 0, 1.5, h);
  }

  const set = (next) => {
    width = next;
    draw();
    report(reading(width));
  };
  view = stage(canvas, draw);
  set(start);
  return {
    run() {},
    set,
    destroy: view.destroy,
  };
}
