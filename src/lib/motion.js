import { useSyncExternalStore } from 'react';

/**
 * One switch for every moving print, and one print moving at a time.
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

/** True only once the reader has pressed Pause, for the figures' own loops. */
export const useHeld = () => useSyncExternalStore(subscribe, () => choice === false, () => false);

export function setMotion(next) {
  choice = next;
  announce();
}

/** Prints on this page, how much of each is on screen, in pixels, and when it last had a turn. */
const onScreen = new Map();
/** Prints shown within this much of each other are seen equally well. */
const LEVEL = 0.9;
let turns = 0;
/** The one whose Play the reader pressed, or that they point at, which leads for as long as it can be seen. */
let asked = null;

function cast() {
  const most = Math.max(...[...onScreen.values()].map(({ area }) => area));
  const level = [...onScreen].filter(([, { area }]) => area > 0 && area >= LEVEL * most);
  // Of those, the one that has waited longest.
  let [lead] = level.sort(([, a], [, b]) => a.turn - b.turn)[0] ?? [];
  if (onScreen.get(asked)?.area) lead = asked;
  for (const cue of onScreen.keys()) cue(cue === lead);
}

export function askFor(cue) {
  asked = cue;
  cast();
}

/** Has had its turn, so a neighbour that is seen as well goes next. */
export function giveWay(cue) {
  if (!onScreen.has(cue)) return;
  turns += 1;
  onScreen.get(cue).turn = turns;
  cast();
}

/** Calls `cue(true)` while `element` is the most visible print, else false. */
export function audition(element, cue) {
  const print = { area: 0, turn: 0 };
  onScreen.set(cue, print);
  const observer = new IntersectionObserver(
    ([entry]) => {
      const { width, height } = entry.intersectionRect;
      print.area = entry.isIntersecting ? width * height : 0;
      if (asked === cue && !entry.isIntersecting) asked = null;
      cast();
    },
    { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] },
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
