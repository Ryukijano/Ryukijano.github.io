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

/** Prints on this page and how much of each is on screen, in pixels. */
const onScreen = new Map();

function cast() {
  let lead = null;
  let most = 0;
  for (const [entry, area] of onScreen) {
    if (area > most) [lead, most] = [entry, area];
  }
  for (const entry of onScreen.keys()) entry(entry === lead);
}

/** Calls `cue(true)` while `element` is the most visible print, else false. */
export function audition(element, cue) {
  onScreen.set(cue, 0);
  const observer = new IntersectionObserver(
    ([entry]) => {
      const { width, height } = entry.intersectionRect;
      onScreen.set(cue, entry.isIntersecting ? width * height : 0);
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
