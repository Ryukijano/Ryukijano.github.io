import { PRINTS, loopSrc } from '../data/prints';
import { cropShare } from './ink';

/** A print's supplied loop, silent and round and round. */
export function reel(id) {
  const film = document.createElement('video');
  Object.assign(film, { muted: true, loop: true, playsInline: true, preload: 'auto' });
  film.setAttribute('aria-hidden', 'true');
  for (const type of ['webm', 'mp4']) {
    film.append(Object.assign(document.createElement('source'), { src: loopSrc(id, type), type: `video/${type}` }));
  }
  return film;
}

/**
 * The loop laid straight over the still, for a browser without WebGL2. It
 * answers to what src/lib/ink-gl.js does, less the lens and the other views.
 */
export function createPlain(box, id) {
  let film = null;
  let running = false;
  const nothing = () => {};
  const roll = () => {
    if (!running || PRINTS[id].loop === false) return;
    if (!film) {
      film = reel(id);
      film.className = 'ink__reel';
      film.style.objectPosition = `50% ${cropShare(PRINTS[id].focus) * 100}%`;
      box.append(film);
    }
    film.play().catch(nothing);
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
      roll();
    },
    stop,
    show(next) {
      if (next === id) return;
      clear();
      id = next;
      roll();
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
