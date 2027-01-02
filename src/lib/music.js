import { useSyncExternalStore } from 'react';

/**
 * The feed's music. The page plays it itself (src/music), it is off until the reader asks
 * for it, and it ends when they leave the feed.
 */
let on = null;
/** How many of its bars stand up, by how much energy it has. None is no music. */
let level = 0;
const BARS = 6;
const listeners = new Set();
/** Why it can't be heard just now: the page is out of sight, or a film has a sound of its own. */
const quiet = new Set();

function tell(next) {
  if (next === level) return;
  level = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Its level, or null on the printed page, which can't hear a press yet. */
export const useMusic = () => useSyncExternalStore(subscribe, () => level, () => null);

export function hush(why, down) {
  quiet[down ? 'add' : 'delete'](why);
  on?.band?.hush(quiet.size > 0);
}

const onHide = () => hush('away', document.hidden);
/** The browser may keep the page for the way back, and then it would come back playing. */
const onLeave = () => setMusic(false);

export function setMusic(wanted) {
  quiet.delete('away');
  const listen = wanted ? 'addEventListener' : 'removeEventListener';
  document[listen]('visibilitychange', onHide);
  window[listen]('pagehide', onLeave);
  // An iPhone with its ringer off would play nothing, and it was asked to.
  if (navigator.audioSession) navigator.audioSession.type = wanted ? 'playback' : 'auto';
  if (!wanted) {
    on?.band?.stop();
    if (!on?.band) on?.ctx.close();
    on = null;
    return tell(0);
  }
  // Safari lets sound begin in the tap itself and not when the scripts have come.
  const ctx = new AudioContext({ latencyHint: 'playback' });
  ctx.resume();
  const mine = (on = { ctx });
  tell(1);
  Promise.all([import('../music/player'), import('../music/track')])
    .then(([{ play }, { default: piece }]) => {
      if (on !== mine) return;
      // Everybody gets the same track on the same day, and another one tomorrow.
      mine.band = play(ctx, piece, { seed: Math.floor(Date.now() / 864e5), tell: (energy) => on === mine && tell(Math.ceil(energy * BARS) || 1) });
      mine.band.hush(quiet.size > 0);
    })
    .catch(() => on === mine && setMusic(false));
}

/** The card in view. Turning one plays. */
let place = 0;
export function turned(now) {
  const way = Math.sign(now - place);
  place = now;
  if (way) on?.band?.turn(way);
}
