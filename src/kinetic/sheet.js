/**
 * The sheet a drawing is made on. A drawing never names a colour, only one of
 * five inks, and never knows what it is being drawn with: a canvas on the page
 * and in a film, or SVG for a still (`svg.js`).
 */
import { clamp, cut } from './geometry.js';

/** The two stocks. `tests/kinetic.test.js` holds these to the page's tokens. */
export const STOCKS = {
  light: { paper: '#f4f2ed', ink: '#1a237e', muted: '#535896', faint: '#c9cad9', seal: '#a8301b' },
  dark: { paper: '#101b2b', ink: '#efe9dc', muted: '#b9c0d0', faint: '#475060', seal: '#f28d76' },
};

export const FACES = {
  mono: '"IBM Plex Mono", ui-monospace, monospace',
  sans: '"IBM Plex Sans", ui-sans-serif, sans-serif',
  serif: '"Source Serif 4", Palatino, serif',
};

/** How a figure is drawn when it is shown the size of a postcard. */
export const POSTCARD = { heavy: 1.8, quiet: true };

const parts = new Map();
const rgb = (hex) => {
  if (!parts.has(hex)) parts.set(hex, [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)));
  return parts.get(hex);
};

/**
 * What a drawing can do.
 *
 * `heavy` thickens every line and `quiet` drops the lettering, for a figure
 * shown the size of a postcard.
 */
export function makeSheet(surface, stock, { heavy = 1, quiet = false } = {}) {
  const inks = STOCKS[stock];
  const tone = (name) => inks[name] ?? name;

  /** The colour a fraction `t` of the way from one ink to another. */
  const mix = (a, b, t) => {
    const [from, to] = [rgb(tone(a)), rgb(tone(b))];
    const k = clamp(t);
    return `#${from.map((v, n) => Math.round(v + (to[n] - v) * k).toString(16).padStart(2, '0')).join('')}`;
  };

  /** Any shape: `trace` gets a pen with moveTo, lineTo, arc and the rest. */
  const shape = (trace, { fill, stroke, w = 2, dash, cap = 'round', join = 'round', alpha = 1 } = {}) => {
    if (alpha <= 0) return;
    surface.path(trace, {
      fill: fill && tone(fill),
      stroke: stroke && tone(stroke),
      w: w * heavy,
      dash: dash?.map((n) => n * Math.sqrt(heavy)),
      cap,
      join,
      alpha,
    });
  };

  const through = (points, close) => (pen) => {
    points.forEach(([x, y], k) => (k ? pen.lineTo(x, y) : pen.moveTo(x, y)));
    if (close) pen.closePath();
  };

  return {
    quiet,
    stock,
    mix,
    /** The paper with a fraction `p` of ink in it. */
    tint: (p) => mix('paper', 'ink', p),
    shape,

    /** A line through `points`. `p` draws only the first part of it. */
    line(points, { p = 1, close = false, stroke = 'ink', ...style } = {}) {
      if (p <= 0 || points.length < 2) return;
      if (close && p >= 1) shape(through(points, true), { stroke, ...style });
      else shape(through(cut(close ? [...points, points[0]] : points, p)), { stroke, ...style });
    },

    /** Many separate strokes, each a pair of ends, laid down together. */
    lines(strokes, { stroke = 'ink', ...style } = {}) {
      if (!strokes.length) return;
      shape((pen) => {
        for (const [a, b] of strokes) {
          pen.moveTo(a[0], a[1]);
          pen.lineTo(b[0], b[1]);
        }
      }, { stroke, ...style });
    },

    fill(points, ink = 'ink', { alpha } = {}) {
      if (points.length > 2) shape(through(points, true), { fill: ink, alpha });
    },

    /** `null` for the fill leaves a ring. */
    dot([x, y], r, fill = 'ink', style = {}) {
      if (r > 0) shape((pen) => pen.arc(x, y, r * Math.sqrt(heavy), 0, 2 * Math.PI), { fill, ...style });
    },

    /** Many dots of one size and ink, laid down together. */
    dots(points, r, fill = 'ink', { alpha } = {}) {
      if (!points.length || r <= 0) return;
      const size = r * Math.sqrt(heavy);
      shape((pen) => {
        for (const [x, y] of points) {
          pen.moveTo(x + size, y);
          pen.arc(x, y, size, 0, 2 * Math.PI);
        }
      }, { fill, alpha });
    },

    /** Bokashi: a polygon inked from one tone at `a` to another at `b`. */
    wash(points, [a, from], [b, to], { alpha = 1 } = {}) {
      if (alpha > 0) surface.wash(through(points, true), a, tone(from), b, tone(to), alpha);
    },

    /** A soft-edged ellipse, darkest in the middle: one Gaussian splat. */
    splat([x, y], [rx, ry], turn, ink = 'ink', alpha = 1) {
      if (alpha > 0 && rx > 0 && ry > 0) surface.splat(x, y, rx, ry, turn, tone(ink), alpha);
    },

    /**
     * Lettering. Six words at a time is plenty, and nothing under 18: the sheet
     * is 360 pixels wide on a phone.
     */
    text(string, x, y, { size = 20, fill = 'ink', anchor = 'start', face = 'mono', weight = 400, italic = false, alpha = 1, always = false } = {}) {
      if ((quiet && !always) || alpha <= 0) return;
      surface.text(String(string), x, y, { size, fill: tone(fill), anchor, face, weight, italic, alpha });
    },
    measure: (string, { size = 20, face = 'mono', weight = 400, italic = false } = {}) => surface.measure(String(string), { size, face, weight, italic }),

    /** Draws `body` moved, scaled, turned, faded or cut to a polygon. */
    group({ at = [0, 0], scale = 1, turn = 0, alpha = 1, clip }, body) {
      if (alpha <= 0) return;
      surface.open({ at, scale, turn, alpha, clip: clip && through(clip, true) });
      // A program under revision may stop half way, and the next frame starts clean.
      try {
        body();
      } finally {
        surface.close();
      }
    },
  };
}

/** A pen for a 2-D canvas context. */
export function canvasSurface(ctx) {
  const alphas = [1];
  const glows = new Map();
  /** The faces lettered in so far, for whoever has to wait for them. */
  const faces = new Set();
  const set = (alpha) => {
    ctx.globalAlpha = alphas.at(-1) * alpha;
  };
  const font = ({ size, face, weight, italic }) => {
    const cut = `${italic ? 'italic ' : ''}${weight} 20px ${FACES[face]}`;
    faces.add(cut);
    return cut.replace('20px', `${size}px`);
  };
  return {
    faces,
    path(trace, { fill, stroke, w, dash, cap, join, alpha }) {
      set(alpha);
      ctx.beginPath();
      trace(ctx);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = w;
        ctx.lineCap = cap;
        ctx.lineJoin = join;
        ctx.setLineDash(dash ?? []);
        ctx.stroke();
      }
    },
    wash(trace, a, from, b, to, alpha) {
      set(alpha);
      const gradient = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
      gradient.addColorStop(0, from);
      gradient.addColorStop(1, to);
      ctx.beginPath();
      trace(ctx);
      ctx.fillStyle = gradient;
      ctx.fill();
    },
    splat(x, y, rx, ry, turn, ink, alpha) {
      set(alpha);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.scale(rx, ry);
      if (!glows.has(ink)) {
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        for (const [at, share] of FALLOFF) glow.addColorStop(at, `${ink}${Math.round(255 * share).toString(16).padStart(2, '0')}`);
        glows.set(ink, glow);
      }
      ctx.fillStyle = glows.get(ink);
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
    },
    text(string, x, y, { size, fill, anchor, face, weight, italic, alpha }) {
      set(alpha);
      ctx.font = font({ size, face, weight, italic });
      ctx.textAlign = anchor === 'middle' ? 'center' : anchor;
      ctx.fillStyle = fill;
      ctx.fillText(string, x, y);
    },
    measure(string, style) {
      ctx.font = font(style);
      return ctx.measureText(string).width;
    },
    open({ at, scale, turn, alpha, clip }) {
      ctx.save();
      alphas.push(alphas.at(-1) * alpha);
      ctx.translate(...at);
      ctx.rotate(turn);
      ctx.scale(scale, scale);
      if (clip) {
        ctx.beginPath();
        clip(ctx);
        ctx.clip();
      }
    },
    close() {
      alphas.pop();
      ctx.restore();
    },
  };
}

/** How a Gaussian falls away, from its middle to two and a half deviations. */
export const FALLOFF = [0, 0.2, 0.4, 0.6, 0.8, 1].map((r) => [r, r === 1 ? 0 : Math.exp(-3.125 * r * r)]);
