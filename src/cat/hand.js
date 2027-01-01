/** What the reader does: where the pointer is and how long it has rested there, and a hold on the cat by hand or by the keys. */
const DRIVES = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '];
/** A pointer on any of these belongs to somebody who is reading, or about to press something. */
const WORDS = 'a, button, input, label, p, li, dt, dd, h1, h2, h3, figcaption, table, pre';

/**
 * `hold` is the button that lies over the cat. `does` is told of a tap (`pet`), of the cat being
 * picked up (`lift`) and let go with a speed in pixels a second (`drop`), and of the keys (`drive`, `enter`).
 */
export function createHand(hold, does) {
  const hand = { x: 0, y: 0, still: 0, seen: false, reads: false, calls: false, answered: null, holds: false, drives: false, keys: {} };
  const on = new AbortController();
  const listen = (target, names, does, passive = true) =>
    names.split(' ').forEach((name) => target.addEventListener(name, does, { signal: on.signal, passive }));

  hand.at = () => [hand.x, hand.y + window.scrollY];
  /** Nothing more is asked of the cat until the pointer has gone somewhere else. */
  hand.done = () => Object.assign(hand, { answered: hand.at(), calls: false });
  hand.leave = () => on.abort();

  listen(window, 'pointermove pointerdown', (event) => {
    const moved = event.type === 'pointermove';
    // A finger that moves is scrolling, unless it has the cat.
    if (moved && ((event.pointerType === 'touch' && !hand.holds) || Math.hypot(event.clientX - hand.x, event.clientY - hand.y) < 2)) return;
    const reads = Boolean(event.target.closest?.(WORDS));
    Object.assign(hand, { x: event.clientX, y: event.clientY, still: 0, seen: true, reads, calls: !moved && !reads });
  });
  listen(window, 'pointercancel', hand.done);

  let path = null;
  listen(hold, 'pointerdown', (event) => {
    if (event.button) return;
    path = [event];
    hand.from = [event.clientX, event.clientY];
    hold.setPointerCapture(event.pointerId);
  });
  listen(hold, 'pointermove', (event) => {
    if (!path) return;
    path.push(event);
    while (path.length > 2 && event.timeStamp - path[0].timeStamp > 90) path.shift();
    if (!hand.holds && Math.hypot(event.clientX - hand.from[0], event.clientY - hand.from[1]) > 5) {
      hand.holds = true;
      does.lift();
    }
  });
  listen(hold, 'pointerup pointercancel', (event) => {
    if (!path) return;
    const [first, last] = [path[0], path.at(-1)];
    path = null;
    if (hand.holds) {
      // A hand that had stopped before it let go throws nothing.
      const time = Math.max(16, event.timeStamp - first.timeStamp) / 1000;
      hand.holds = false;
      hand.done();
      does.drop((last.clientX - first.clientX) / time, (last.clientY - first.clientY) / time);
    } else if (event.type === 'pointerup') does.pet();
  });

  listen(hold, 'keydown', (event) => {
    const { key } = event;
    if (key === 'Escape') hold.blur();
    if (key === 'Enter') does.enter();
    if (DRIVES.includes(key)) {
      Object.assign(hand, { drives: true }).keys[key] = true;
      does.drive();
    } else if (key !== 'Enter') return;
    event.preventDefault();
  }, false);
  listen(hold, 'keyup', ({ key }) => {
    hand.keys[key] = false;
  });
  listen(hold, 'blur', () => {
    Object.assign(hand, { drives: false, keys: {} });
    hand.done();
  });
  return hand;
}
