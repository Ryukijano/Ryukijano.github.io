import { PRINTS, loopSrc } from '../data/prints';
import { cropShare } from './ink';

/** A loop, silent and round and round. `id` is a print, or the path of a film less its ending. */
export function reel(id) {
  const film = document.createElement('video');
  Object.assign(film, { muted: true, loop: true, playsInline: true, preload: 'auto' });
  film.setAttribute('aria-hidden', 'true');
  for (const type of ['webm', 'mp4']) {
    film.append(Object.assign(document.createElement('source'), { src: id.includes('/') ? `${id}.${type}` : loopSrc(id, type), type: `video/${type}` }));
  }
  return film;
}

/** Milliseconds a loop may take to show its first frame. */
const WAIT = 6000;

/**
 * Plays it. `refused` hears of a browser that will not, as a phone saving power
 * will not, and of one that says yes and then shows nothing. With `rise`, a film
 * at its first frame comes up over the picture at rest that it takes over from,
 * and gathers speed.
 */
export function roll(film, refused, rise = false) {
  if (rise && !film.currentTime) {
    film.animate({ opacity: [0, 1] }, 600);
    film.playbackRate = 0.2;
    const quicken = setInterval(() => {
      film.playbackRate = Math.min(1, film.playbackRate + 0.1);
      if (film.playbackRate === 1) clearInterval(quicken);
    }, 150);
  }
  film.play().catch(({ name }) => name === 'AbortError' || refused());
  setTimeout(() => film.paused || film.currentTime > 0 || refused(), WAIT);
}

/**
 * The loop laid straight over the still, for a browser without WebGL2. It
 * answers to what src/lib/ink-gl.js does, less the lens and the other views.
 */
export function createPlain(box, id, refused) {
  let film = null;
  let running = false;
  const nothing = () => {};
  const go = () => {
    if (!running) return;
    if (!film) {
      film = reel(id);
      film.className = 'ink__reel';
      film.style.objectPosition = `50% ${cropShare(PRINTS[id].focus) * 100}%`;
      box.append(film);
    }
    roll(film, refused);
  };
  const stop = () => {
    running = false;
    film?.pause();
  };
  const clear = () => {
    film?.remove();
    film = null;
  };
  return {
    play() {
      running = true;
      go();
    },
    stop,
    show(next) {
      if (next === id) return;
      clear();
      id = next;
      go();
    },
    destroy() {
      stop();
      clear();
    },
    draw: nothing,
    sweep: nothing,
    setView: nothing,
    point: nothing,
    leave: nothing,
  };
}
