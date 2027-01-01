/**
 * The page at /music: pictures and the track, and not a word. A tap wakes it and another
 * puts it to rest. The track goes its own way. Scrolling melts one picture into the next
 * and opens the music up, and the light on the walls shows how far.
 */
import { wheel } from '../lib/wheel.js';
import { FILMS } from './films.js';
import { play } from './player.js';
import piece from './track.js';

const $ = (id) => document.getElementById(id);
const feed = $('feed');
const stage = $('stage');
const glow = document.querySelector('canvas');
const light = glow.getContext('2d');
/** What is thrown on the walls is worked out very small, and comes round to a new picture slowly. */
const dim = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
const lamp = dim.getContext('2d');
const button = $('music');
const bars = [...button.children];
const out = $('out');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const between = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Somebody who counts their data gets the pictures without their movement. */
const frugal = navigator.connection?.saveData;

let music = null;
let energy = 0;
let on = false;
let at = 0;

/* ---- The pictures: the scroller is empty, and where it stands says which pictures are seen, and how much of each. */
const shown = new Map();
function longer() {
  // It has no end.
  while (feed.children.length < at + 8) feed.append(...FILMS.map(() => document.createElement('div')));
}
function fit({ film, shape }) {
  const [w, h] = [innerWidth, innerHeight];
  // It fills the window where that hides less than half of it. Otherwise it is whole, and its edges melt into the light.
  const cover = between(w / h / shape, 0, 1) * between((shape * h) / w, 0, 1) > 0.52;
  const wide = cover ? Math.max(w, h * shape) : Math.min(w, h * shape);
  const [fw, fh] = cover ? [w, h] : [wide, wide / shape];
  Object.assign(film.style, { width: `${Math.ceil(fw)}px`, height: `${Math.ceil(fh)}px` });
  const side = cover ? '' : wide < w - 1 ? 'to right' : 'to bottom';
  film.style.maskImage = film.style.webkitMaskImage = side && `linear-gradient(${side}, transparent, #000 16%, #000 84%, transparent)`;
  return { cover, fw, fh };
}
/** The walls carry on where the picture stops, as if it stood between mirrors. */
function throwLight(view, { shape, cover, fw, fh }) {
  const [W, H] = [dim.width, dim.height];
  const scale = W / innerWidth;
  // A picture that fills the window is thrown whole.
  const [w, h] = cover ? [Math.max(W, H * shape), Math.max(W, H * shape) / shape] : [fw * scale, fh * scale];
  const [nx, ny] = [Math.ceil((W / w - 1) / 2 - 0.01), Math.ceil((H / h - 1) / 2 - 0.01)];
  for (let x = -nx; x <= nx; x++)
    for (let y = -ny; y <= ny; y++) {
      lamp.setTransform(x % 2 ? -1 : 1, 0, 0, y % 2 ? -1 : 1, W / 2 + x * w, H / 2 + y * h);
      lamp.drawImage(view, -w / 2, -h / 2, w, h);
    }
}
function walls() {
  const long = 26 / Math.max(innerWidth, innerHeight);
  Object.assign(dim, { width: Math.round(innerWidth * long), height: Math.round(innerHeight * long) });
  Object.assign(glow, { width: dim.width * 5, height: dim.height * 5 });
  Object.assign(light, { imageSmoothingEnabled: true, imageSmoothingQuality: 'high' });
  lamp.fillRect(0, 0, dim.width, dim.height);
}
function hang(k) {
  const [name, shape] = FILMS[k % FILMS.length];
  const film = document.createElement('video');
  for (const word of ['muted', 'loop', 'playsinline']) film.setAttribute(word, '');
  Object.assign(film, { muted: true, preload: 'auto', poster: `/assets/prints/${name}.webp` });
  if (!frugal) film.src = `/assets/prints/${name}.mp4`;
  const still = Object.assign(new Image(), { src: film.poster });
  const one = { film, still, shape };
  Object.assign(one, fit(one));
  stage.append(film);
  shown.set(k, one);
}
function pictures() {
  for (const [k, { film }] of shown)
    if (Math.abs(k - at) > 2) {
      film.removeAttribute('src');
      film.load();
      film.remove();
      shown.delete(k);
    }
  for (const k of [at, at + 1, at - 1, at + 2]) if (k >= 0 && !shown.has(k)) hang(k);
  for (const [k, { film }] of shown) {
    if (on && !document.hidden && !calm.matches && !frugal && k === at) film.play().catch(() => {});
    else film.pause();
  }
}
calm.onchange = pictures;
addEventListener('resize', () => {
  walls();
  settling = 90;
  for (const one of shown.values()) Object.assign(one, fit(one));
  feed.scrollTo({ top: at * feed.clientHeight, behavior: 'instant' });
  move();
});

/* ---- The light. */
let [awake, open, beat, mean, drawing, was] = [0, 0, 0, 0, false, 0];
const ear = { bins: null, node: null };
const EDGES = [1, 3, 6, 12, 30, 80, 200];
const move = () => {
  if (!drawing) requestAnimationFrame(draw);
  drawing = true;
};
function draw(time) {
  // By the clock and not by the frame, so that it is the same light on every screen.
  const passed = between((time - was) / 1000, 0.004, 0.1);
  was = time;
  const near = (rate) => 1 - Math.exp(-rate * passed);
  const place = feed.scrollTop / feed.clientHeight;
  const still = calm.matches;
  awake += ((on ? 1 : 0) - awake) * near(3.7);
  open += ((on ? energy : 0) - open) * near(5);
  let low = 0;
  if (on && music) {
    ear.node.getByteFrequencyData(ear.bins);
    bars.forEach((bar, k) => {
      let most = 0;
      for (let i = EDGES[k]; i < EDGES[k + 1]; i++) most = Math.max(most, ear.bins[i]);
      if (!k) low = most / 255;
      bar.style.transform = `scaleY(${0.12 + 0.88 * (most / 255) ** 1.8})`;
    });
  }
  mean += (low - mean) * near(1.8);
  beat = still ? 0 : Math.max(beat * (1 - near(9)), between((low - mean) * 3, 0, 1) * awake);

  // One picture melts into the next, and each drifts a little as it goes.
  for (const [k, { film, cover }] of shown) {
    const d = place - k;
    const seen = between(1 - Math.abs(d), 0, 1);
    film.style.opacity = seen * seen * (3 - 2 * seen);
    film.style.transform = `translate(-50%, calc(-50% - ${still ? 0 : d * (cover ? 8 : 14)}%)) scale(${still ? 1 : 1.01 + (cover ? 0.2 : 0.07) * Math.abs(d) + 0.008 * beat})`;
    film.style.zIndex = k === Math.round(place) ? 1 : 0;
  }
  stage.style.opacity = 0.5 + 0.5 * awake;

  const now = shown.get(Math.round(place));
  const view = now && (now.film.readyState > 1 && !now.film.seeking ? now.film : now.still.complete && now.still.naturalWidth ? now.still : null);
  if (view) {
    lamp.globalAlpha = near(6);
    throwLight(view, now);
    light.drawImage(dim, 0, 0, glow.width, glow.height);
  }
  glow.style.opacity = between(0.3 + awake * (0.2 + 0.5 * open + 0.14 * beat), 0, 1);

  // Every move of the scroller asks for a frame itself.
  drawing = on || awake > 0.01 || settling-- > 0;
  if (drawing) requestAnimationFrame(draw);
}
/** So many frames more, for the light to come round to a new picture. */
let settling = 90;

/* ---- The music. */
function wake(wanted = !on) {
  on = wanted;
  // An iPhone with its ringer off would play nothing, and it was asked to.
  if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'auto';
  // An iPhone in Lockdown Mode has no Web Audio. The pictures move all the same.
  if (!music && on && globalThis.AudioContext) {
    const ctx = new AudioContext({ latencyHint: 'playback' });
    ctx.resume();
    // The same track as in the feed: one for everybody today, and another tomorrow.
    music = play(ctx, piece, { seed: Math.floor(Date.now() / 864e5), tell: (next) => (energy = next) });
    ear.node = Object.assign(ctx.createAnalyser(), { fftSize: 1024, smoothingTimeConstant: 0.72 });
    ear.bins = new Uint8Array(ear.node.frequencyBinCount);
    music.loud.connect(ear.node);
  } else music?.hush(!on);
  button.setAttribute('aria-pressed', on);
  if (!on) bars.forEach((bar) => (bar.style.transform = ''));
  pictures();
  move();
}
feed.addEventListener('click', () => wake());
// A click doesn't bring the keys here, or the next one pressed would draw a frame round the window.
feed.addEventListener('mousedown', (event) => event.button || event.preventDefault());
button.addEventListener('click', () => wake());
out.addEventListener('click', (event) => {
  // Whoever came from a page of the site goes back to where they were on it. In a tab of its own there is nothing to go back to.
  const back = globalThis.navigation ? navigation.canGoBack : history.length > 1 && document.referrer.startsWith(`${location.origin}/`);
  if (event.ctrlKey || event.metaKey || event.shiftKey || !back) return;
  event.preventDefault();
  history.back();
});
// Nobody wants music from a tab they can't find.
document.addEventListener('visibilitychange', () => {
  if (!on) return;
  music?.hush(document.hidden);
  // The browser stops the film of a page it freezes, and wouldn't start it again.
  pictures();
});
// It may also keep the page for the way back, and then that is found at rest.
addEventListener('pagehide', () => on && wake(false));

/* ---- The scroll. */
feed.addEventListener(
  'scroll',
  () => {
    move();
    const now = Math.max(0, Math.round(feed.scrollTop / feed.clientHeight));
    if (now === at) return;
    if (on) music?.turn(Math.sign(now - at));
    at = now;
    settling = 90;
    longer();
    pictures();
  },
  { passive: true },
);
/** Quick steps add up, though the scroll is still on its way to the first of them. A key held down goes one at a time. */
let [aim, asked] = [0, 0];
function go(way, { timeStamp, repeat }) {
  const late = repeat || timeStamp - asked > 900 || Math.abs(aim - at) > 6;
  aim = between((late ? at : aim) + way, 0, at + 7);
  asked = timeStamp;
  feed.scrollTo({ top: aim * feed.clientHeight, behavior: calm.matches ? 'auto' : 'smooth' });
}
const turn = wheel((way) => go(way, { timeStamp: performance.now() }));
addEventListener('wheel', turn, { passive: false });
addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const step = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, j: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1, k: -1 }[event.key];
  if (step) {
    event.preventDefault();
    if (!music) wake(true);
    go(step, event);
  } else if ((event.key === ' ' || event.key === 'Enter') && event.target !== button && event.target !== out) {
    event.preventDefault();
    if (!event.repeat) wake();
  }
});

walls();
longer();
pictures();
move();
