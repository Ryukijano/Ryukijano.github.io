import { useSyncExternalStore } from 'react';

/**
 * One switch for every moving picture. All that can be seen well move together.
 *
 * Motion starts off when the reader's system asks for less of it. Pressing
 * Play or Pause on any print is a choice about all of them, and it lasts for
 * the visit.
 */
let choice = null;
const listeners = new Set();
const reducedQuery = () => window.matchMedia('(prefers-reduced-motion: reduce)');

const playing = () => choice ?? !reducedQuery().matches;
const announce = () => listeners.forEach((listener) => listener());

function subscribe(listener) {
  const query = reducedQuery();
  listeners.add(listener);
  query.addEventListener('change', listener);
  return () => {
    listeners.delete(listener);
    query.removeEventListener('change', listener);
  };
}

export const useMotion = () => useSyncExternalStore(subscribe, playing, () => false);

/** What the reader last said about all of them, or null: for the recorded loops, which a media query stills. */
export const useChoice = () => useSyncExternalStore(subscribe, () => choice, () => null);

export function setMotion(next) {
  choice = next;
  announce();
}

/** The pictures on this page, and how much of each is on screen: in pixels, and as a share of it. */
const onScreen = new Map();
/** The best seen always moves, however little of it there is, and so does any seen nearly as well. */
const LEVEL = 0.9;
/** A still at the edge of the window reads as a page of stills, so a sixth of a picture is enough to move it. */
const ENOUGH = 0.15;
/** As many as move at once. A window would have to be very large to show more. */
const CAST = 6;

function cast() {
  const most = Math.max(...[...onScreen.values()].map(({ area }) => area));
  const seen = [...onScreen].filter(([, { area, share }]) => area > 0 && (share >= ENOUGH || area >= LEVEL * most));
  seen.sort(([, a], [, b]) => b.area - a.area);
  const moving = new Set(seen.slice(0, CAST).map(([cue]) => cue));
  for (const cue of onScreen.keys()) cue(moving.has(cue));
}

/** Calls `cue(true)` while `element` is among the pictures that move, else false. */
export function audition(element, cue) {
  const print = { area: 0, share: 0 };
  onScreen.set(cue, print);
  const observer = new IntersectionObserver(
    ([entry]) => {
      const { width, height } = entry.intersectionRect;
      print.area = entry.isIntersecting ? width * height : 0;
      print.share = entry.intersectionRatio;
      cast();
    },
    { threshold: [0, 0.15, 0.2, 0.4, 0.6, 0.8, 1] },
  );
  observer.observe(element);
  return () => {
    observer.disconnect();
    onScreen.delete(cue);
    cast();
  };
}

/** The stock in use. The server renders light; the inline script corrects it. */
function watchTheme(listener) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

export const useTheme = () =>
  useSyncExternalStore(
    watchTheme,
    () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'),
    () => 'light',
  );
