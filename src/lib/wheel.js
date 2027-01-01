/** Milliseconds without a word from the wheel that end a push. */
const PAUSE = 160;
/** A step is under way for this long, and nothing more is heard. */
const DEAF = 260;
/** A mouse wheel kept rolling goes on at this pace. */
const ROLL = 420;
/** Pixels in one event, and milliseconds between two. A mouse sends a hundred or so to a notch, and never as thick and fast as a trackpad. */
const NOTCH = 50;
const APART = 24;
/** Pixels too few to mean anything. */
const SLIP = 4;
/** Pixels in one event that no push comes near while it dies away. */
export const PUSH = 200;
/** Milliseconds in which the rest of a push reaches the page after what was under the pointer has gone. */
const REST = 500;

/** A push that has turned the page where the page couldn't hear it, over a player. */
let unheard = null;
export const follow = (way) => (unheard = { way, until: performance.now() + REST });

/**
 * Turns the wheel into steps of one card, down (1) or up (-1). Left to itself the
 * browser goes back to the card it came from after a notch of a mouse, which is a
 * tenth of the way. A trackpad goes on sending long after the fingers have left it,
 * always less and less, so only a pause, a harder push or a push the other way counts
 * as another step.
 */
export function wheel(step) {
  let heard = -Infinity;
  let stepped = -Infinity;
  /** How hard it has been pushed of late. It falls slowly, so that an unsteady hand is still one push. */
  let force = 0;
  let way = 0;
  let sideways = false;
  return (event) => {
    // Zoomed in on with two fingers, the card is the reader's to move about.
    if (event.ctrlKey || globalThis.visualViewport?.scale > 1) return;
    const now = event.timeStamp;
    // What comes now is the rest of it, and no new push.
    if (unheard?.until > now) {
      heard = stepped = now;
      force = PUSH;
      way = unheard.way;
      sideways = false;
    }
    unheard = null;
    const gap = now - heard;
    heard = now;
    // Settled once for a push. One that slants is otherwise half the browser's and half ours.
    if (gap > PAUSE) sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (sideways) return;
    event.preventDefault();
    // Firefox counts a mouse in lines.
    const push = Math.abs(event.deltaY) * (event.deltaMode ? 33 : 1);
    // A finger lifting can slip back a pixel or two. More than that is a change of mind.
    if (push > SLIP) {
      if (Math.sign(event.deltaY) === -way) {
        force = 0;
        stepped = -Infinity;
      }
      way = Math.sign(event.deltaY);
    }
    const since = now - stepped;
    const rolling = gap > APART && push >= NOTCH && push >= force && since > ROLL;
    const fresh = gap > PAUSE || push > 1.5 * force + SLIP || rolling;
    force = Math.max(push, 0.9 * force);
    if (!push || !fresh || since < DEAF) return;
    stepped = now;
    step(Math.sign(event.deltaY));
  };
}
