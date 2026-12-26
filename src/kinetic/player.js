import { H, W } from './geometry.js';
import { pace as tempo } from './pace.js';
import { POSTCARD, STOCKS, canvasSurface, makeSheet } from './sheet.js';

/** Past two dots to a pixel nobody sees the difference, and every frame pays for it. */
const SHARPEST = 2;
/** A pinned figure hangs at a slant, and lines drawn at one dot to a pixel go soft in turning. */
const SOFTEST = 1.5;
/** A frame that takes longer than this, in milliseconds, is drawn coarser. */
const SLOW = 11;

export const settings = (scene) => Object.fromEntries((scene.knobs ?? []).map((knob) => [knob.id, knob.value]));

const figure = (s, { scene, t, data, knobs }) => scene.draw(s, t, data, knobs);

/** Draws one moment of a drawing on a canvas `width` pixels wide. */
export function paintOn(ctx, surface, moment, width, small = false) {
  const { scene, stock, size = [W, H], paint = figure } = moment;
  const height = Math.round((width * size[1]) / size[0]);
  if (ctx.canvas.width !== width || ctx.canvas.height !== height) Object.assign(ctx.canvas, { width, height });
  moment.data ??= scene.setup?.(moment.knobs) ?? {};
  const scale = width / size[0];
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = STOCKS[stock].paper;
  ctx.fillRect(0, 0, ...size);
  const s = makeSheet(surface, stock, small ? POSTCARD : undefined);
  s.group((small && scene.small) || {}, () => paint(s, moment));
}

/**
 * Runs one drawing on a canvas laid over its still. The canvas joins the page
 * once it has something to show that the still does not: when the drawing plays,
 * or is dragged.
 *
 * A moment may bring its own `size` and `paint(s, moment)`, for a sheet with
 * more on it than the figure. `onRound` is called each time a playing drawing
 * comes back to the moment of its still.
 */
export function perform(box, scene, { stock, small = false, onTime, onRound }) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const surface = canvasSurface(ctx);
  canvas.className = 'drawing__live';
  canvas.setAttribute('aria-hidden', 'true');

  const moment = { scene, stock, t: scene.still, knobs: settings(scene), data: null };
  let sharp = Math.min(SHARPEST, Math.max(SOFTEST, window.devicePixelRatio || 1));
  let pace = 0;
  let wide = box.clientWidth;
  let frame = 0;
  let last = 0;
  let gone = false;
  const rate = tempo(scene);

  function draw() {
    const width = Math.round(wide * sharp);
    if (!width) return;
    const began = performance.now();
    paintOn(ctx, surface, moment, width, small);
    pace = pace * 0.9 + (performance.now() - began) * 0.1;
    if (pace > SLOW && sharp > 1) [sharp, pace] = [Math.max(1, sharp * 0.75), 0];
  }

  // Drawn out of sight to learn which faces it letters in, and the still stays
  // up until they are here: no frame is ever shown in a stand-in font. The still
  // has all the lettering, and the moment asked for may have none.
  const prepare = async () => {
    const { t } = moment;
    for (const at of [scene.still, t]) {
      moment.t = at;
      draw();
    }
    await Promise.all([...surface.faces].map((face) => document.fonts.load(face)));
  };
  const show = () => {
    // The reader may have left while it was waiting for its lettering.
    if (gone) return;
    draw();
    if (!canvas.isConnected) box.append(canvas);
    onTime?.(moment.t);
  };

  const watch = new ResizeObserver(([entry]) => {
    wide = entry.contentRect.width;
    if (canvas.isConnected) draw();
  });
  watch.observe(box);

  function step(now) {
    frame = requestAnimationFrame(step);
    const before = moment.t;
    // A tab that has been away does not make up the time.
    moment.t = (before + (rate(before) * Math.min(100, now - (last || now))) / 1000) % scene.seconds;
    last = now;
    show();
    if (before < scene.still && moment.t >= scene.still) onRound?.();
  }

  const player = {
    moment,
    surface,
    async play() {
      if (frame) return;
      frame = -1;
      if (!canvas.isConnected) await prepare();
      if (frame === -1) [last, frame] = [0, requestAnimationFrame(step)];
    },
    stop() {
      if (frame > 0) cancelAnimationFrame(frame);
      frame = 0;
    },
    /** Goes to a moment, or takes another stock, knob or sheet, and shows it. */
    async set(change) {
      if (change.knobs) moment.data = null;
      Object.assign(moment, change);
      // The still is there on both stocks, so there is nothing to draw yet.
      if (!canvas.isConnected && Object.keys(change).join() === 'stock') return;
      if (!canvas.isConnected || change.paint) await prepare();
      if (frame <= 0) show();
    },
    /** Back to the still. */
    rest() {
      player.stop();
      canvas.remove();
      moment.t = scene.still;
      onTime?.(moment.t);
    },
    destroy() {
      gone = true;
      player.stop();
      watch.disconnect();
      canvas.remove();
    },
  };
  return player;
}
