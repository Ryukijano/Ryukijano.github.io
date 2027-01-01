import { useSyncExternalStore } from 'react';

/**
 * What the cat believes, which the Playground can change: how many jumps it tries in its
 * head before it makes one, and how hard it thinks things fall, as a share of how they do.
 * `learns` lets it put half of that error right after each jump. `heard` is told how every
 * jump came out, and `call` brings the cat to a place on the page.
 */
export const MIND = { many: 150, pull: 1, learns: false, heard: null, call: null };

const KEY = 'site-cat';
const listeners = new Set();
let out = null;

/** Whether it has been put out. Kept for the next visit, where there is somewhere to keep it. */
export function isOut() {
  if (out === null) {
    try { out = localStorage.getItem(KEY) === 'out'; } catch { out = false; }
  }
  return out;
}

export function putOut(next) {
  out = next;
  try { localStorage.setItem(KEY, out ? 'out' : 'in'); } catch { /* For this visit only, then. */ }
  listeners.forEach((listener) => listener());
}

const watch = (listener) => listeners.add(listener) && (() => listeners.delete(listener));
/** No page comes with the cat in it: it needs the script to live, so `printed` is what a page says without one. */
export const useOut = (printed) => useSyncExternalStore(watch, isOut, () => printed);
