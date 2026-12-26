/**
 * What the studio hands over: a frame as pixels or as shapes, or the loop as a
 * film. All of it is made in the browser, by the program that is on the bench.
 */
import { H, W } from './geometry.js';
import { pace } from './pace.js';
import { paintOn } from './player.js';
import { STOCKS, canvasSurface, makeSheet } from './sheet.js';
import { svgSurface } from './svg.js';

/** Pixels across for a figure on its own. A printed sheet has a size already. */
const WIDE = 2560;
const FILM = 1920;

/** The site's fonts by the face and cut a drawing asks for. */
const FONTS = {
  mono: ['IBM Plex Mono', '400', 'normal', 'ibm-plex-mono-400'],
  sans: ['IBM Plex Sans', '400', 'normal', 'ibm-plex-sans-400'],
  'sans italic': ['IBM Plex Sans', '400', 'italic', 'ibm-plex-sans-italic-400'],
  serif: ['Source Serif 4', '400 700', 'normal', 'source-serif-4-upright-var'],
  'serif italic': ['Source Serif 4', '400', 'italic', 'source-serif-4-italic'],
};

async function fontFace(cut) {
  const [family, weight, style, file] = FONTS[cut];
  const bytes = new Uint8Array(await (await fetch(`/fonts/${file}.woff2`)).arrayBuffer());
  const text = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
  return `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${text})}`;
}

function save(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

/** Paints a moment, and again if it had to wait for a face it is lettered in. */
async function paintLettered(ctx, surface, moment, width) {
  paintOn(ctx, surface, moment, width);
  await Promise.all([...surface.faces].map((face) => document.fonts.load(face)));
  paintOn(ctx, surface, moment, width);
}

export async function takePng(moment, name) {
  const ctx = document.createElement('canvas').getContext('2d', { alpha: false });
  await paintLettered(ctx, canvasSurface(ctx), { ...moment }, moment.paint ? 2 * moment.size[0] : WIDE);
  save(await new Promise((done) => ctx.canvas.toBlob(done, 'image/png')), `${name}.png`);
}

/** Shapes and live text, with the fonts it is set in carried inside the file. */
export async function takeSvg(moment, name) {
  const copy = { ...moment };
  const ctx = document.createElement('canvas').getContext('2d');
  const pen = canvasSurface(ctx);
  // Painted first, because the lettering is measured with the faces it is set in.
  await paintLettered(ctx, pen, copy, W);
  const { scene, stock, t, data, knobs, size = [W, H], paint } = copy;
  const used = new Set();
  const surface = svgSurface({ measure: pen.measure });
  const { text } = surface;
  surface.text = (string, x, y, style) => {
    used.add(`${style.face}${style.italic ? ' italic' : ''}`);
    text(string, x, y, style);
  };
  const s = makeSheet(surface, stock);
  if (paint) paint(s, copy);
  else scene.draw(s, t, data, knobs);

  const style = (await Promise.all([...used].map(fontFace))).join('');
  const file = surface.svg({ width: size[0], height: size[1], paper: STOCKS[stock].paper, style });
  save(new Blob([file], { type: 'image/svg+xml' }), `${name}.svg`);
}

/** The kinds of film this browser can make, the most widely accepted first. */
const KINDS = ['video/mp4;codecs=avc1.640033', 'video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
export const filmKind = () => KINDS.find((kind) => window.MediaRecorder?.isTypeSupported(kind)) ?? null;

/**
 * Films one loop from its first moment, at the pace it plays, and calls
 * `onTime` as it goes. Stops early, and keeps nothing, when `signal` says so.
 */
export async function takeFilm(moment, name, { onTime, signal }) {
  const kind = filmKind();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const surface = canvasSurface(ctx);
  const film = { ...moment, t: 0 };
  const width = film.paint ? film.size[0] : FILM;
  const rate = pace(film.scene);
  // The still has all the lettering, so it is painted first, and never filmed.
  await paintLettered(ctx, surface, { ...film, t: film.scene.still }, width);
  paintOn(ctx, surface, film, width);

  const tape = new MediaRecorder(canvas.captureStream(60), { mimeType: kind, videoBitsPerSecond: 16_000_000 });
  const parts = [];
  tape.ondataavailable = ({ data }) => parts.push(data);
  const stopped = new Promise((done) => (tape.onstop = done));
  tape.start(1000);

  await new Promise((done) => {
    let last = 0;
    const step = (now) => {
      // Out of sight the browser stops drawing, so the tape stops with it.
      const gap = now - (last || now);
      last = now;
      film.t += (rate(film.t) * Math.min(100, gap)) / 1000;
      if (signal.aborted || film.t >= film.scene.seconds) return done();
      paintOn(ctx, surface, film, width);
      onTime(film.t);
      return requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    const hide = () => (document.hidden ? tape.pause() : tape.resume());
    document.addEventListener('visibilitychange', hide);
    stopped.then(() => document.removeEventListener('visibilitychange', hide));
  });
  tape.stop();
  await stopped;
  if (!signal.aborted) save(new Blob(parts, { type: kind.split(';')[0] }), `${name}.${kind.includes('mp4') ? 'mp4' : 'webm'}`);
}
