/**
 * The same sheet, written out as SVG: the stills on the page, the frames the
 * scripts look at, and the vector copy the studio hands over.
 *
 * `letter(string, style)` returns `{ width, glyphs }` with each glyph as an
 * outline, for a renderer that has no fonts. Without it the lettering is text,
 * and `measure(string, style)` says how wide it comes out.
 */
import { FACES, FALLOFF } from './sheet.js';

// A tenth of a unit is a fifth of a pixel on the sharpest screens, and rounding
// to it takes a quarter off the size of a still.
const n = (value) => String(Math.round(value * 10) / 10);
const fine = (value) => String(Math.round(value * 1000) / 1000);
const escaped = (string) => string.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The canvas path calls, collected as the `d` of a path. */
class Pen {
  d = '';
  moveTo(x, y) {
    this.d += `M${n(x)} ${n(y)}`;
  }
  lineTo(x, y) {
    this.d += `L${n(x)} ${n(y)}`;
  }
  quadraticCurveTo(a, b, x, y) {
    this.d += `Q${[a, b, x, y].map(n).join(' ')}`;
  }
  bezierCurveTo(a, b, c, e, x, y) {
    this.d += `C${[a, b, c, e, x, y].map(n).join(' ')}`;
  }
  rect(x, y, w, h) {
    this.d += `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
  }
  arc(x, y, r, from, to, back = false) {
    this.ellipse(x, y, r, r, 0, from, to, back);
  }
  ellipse(x, y, rx, ry, turn, from, to, back = false) {
    const at = (a) => {
      const [u, v] = [rx * Math.cos(a), ry * Math.sin(a)];
      return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)];
    };
    const full = 2 * Math.PI;
    let sweep = to - from;
    if (Math.abs(sweep) < full) sweep = back ? -((((from - to) % full) + full) % full) : ((sweep % full) + full) % full;
    else sweep = Math.sign(sweep) * full;
    const start = at(from);
    const nearby = this.d && !this.d.endsWith('z');
    if (!nearby) this.moveTo(...start);
    else this.lineTo(...start);
    // An SVG arc cannot say a whole turn, so every arc goes in two halves. Half
    // of a circle ends a whole width away, and a radius rounded up from that
    // would bow it flat. Rounded down, the arc is stretched to fit.
    const r = Math.abs(sweep) === full ? (v) => n(Math.max(0.1, Math.floor(v * 10 - 0.5) / 10)) : n;
    for (const half of [0.5, 1]) {
      const [ex, ey] = at(from + sweep * half);
      this.d += `A${r(rx)} ${r(ry)} ${n((turn * 180) / Math.PI)} 0 ${sweep > 0 ? 1 : 0} ${n(ex)} ${n(ey)}`;
    }
  }
  closePath() {
    this.d += 'z';
  }
}

export function svgSurface({ letter, measure = (string, style) => letter(string, style).width }) {
  const defs = [];
  const body = [];
  const alphas = [1];
  const outlines = new Map();
  let made = 0;
  const faded = (alpha) => {
    const total = alphas.at(-1) * alpha;
    return total < 1 ? ` opacity="${fine(total)}"` : '';
  };
  const traced = (trace) => {
    const pen = new Pen();
    trace(pen);
    return pen.d;
  };

  return {
    path(trace, { fill, stroke, w, dash, cap, join, alpha }) {
      const d = traced(trace);
      if (!d) return;
      body.push(
        `<path d="${d}" fill="${fill ?? 'none'}"${
          stroke ? ` stroke="${stroke}" stroke-width="${fine(w)}" stroke-linecap="${cap}" stroke-linejoin="${join}"${dash ? ` stroke-dasharray="${dash.map(n).join(' ')}"` : ''}` : ''
        }${faded(alpha)}/>`,
      );
    },
    wash(trace, a, from, b, to, alpha) {
      const id = `w${(made += 1)}`;
      defs.push(
        `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`,
      );
      body.push(`<path d="${traced(trace)}" fill="url(#${id})"${faded(alpha)}/>`);
    },
    splat(x, y, rx, ry, turn, ink, alpha) {
      const id = `s${ink.slice(1)}`;
      if (!outlines.has(id)) {
        outlines.set(id, true);
        defs.push(`<radialGradient id="${id}">${FALLOFF.map(([at, share]) => `<stop offset="${at}" stop-color="${ink}" stop-opacity="${fine(share)}"/>`).join('')}</radialGradient>`);
      }
      body.push(`<ellipse rx="${n(rx)}" ry="${n(ry)}" transform="translate(${n(x)} ${n(y)}) rotate(${n((turn * 180) / Math.PI)})" fill="url(#${id})"${faded(alpha)}/>`);
    },
    text(string, x, y, style) {
      const { size, fill, anchor, face, weight, italic, alpha } = style;
      if (!letter) {
        body.push(
          `<text x="${n(x)}" y="${n(y)}" font-family="${FACES[face].replace(/"/g, "'")}" font-size="${n(size)}" font-weight="${weight}"${italic ? ' font-style="italic"' : ''} text-anchor="${anchor}" fill="${fill}"${faded(alpha)}>${escaped(string)}</text>`,
        );
        return;
      }
      const { width, glyphs } = letter(string, style);
      const left = x - { start: 0, middle: width / 2, end: width }[anchor];
      body.push(`<g fill="${fill}"${faded(alpha)}>`);
      for (const { key, d, scale, dx } of glyphs) {
        if (!d) continue;
        if (!outlines.has(key)) {
          outlines.set(key, `g${outlines.size}`);
          defs.push(`<path id="${outlines.get(key)}" d="${d}"/>`);
        }
        body.push(`<use href="#${outlines.get(key)}" transform="translate(${fine(left + dx)} ${fine(y)}) scale(${scale.toFixed(5)} ${(-scale).toFixed(5)})"/>`);
      }
      body.push('</g>');
    },
    measure,
    open({ at, scale, turn, alpha, clip }) {
      alphas.push(alphas.at(-1) * alpha);
      let cut = '';
      if (clip) {
        const id = `c${(made += 1)}`;
        defs.push(`<clipPath id="${id}"><path d="${traced(clip)}"/></clipPath>`);
        cut = ` clip-path="url(#${id})"`;
      }
      body.push(`<g transform="translate(${n(at[0])} ${n(at[1])}) rotate(${n((turn * 180) / Math.PI)}) scale(${fine(scale)})"${cut}>`);
    },
    close() {
      alphas.pop();
      body.push('</g>');
    },
    /** The finished sheet. `style` goes in a <style>, for an embedded font. */
    svg({ width, height, paper, style = '' }) {
      return (
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
        `${style ? `<style>${style}</style>` : ''}${defs.length ? `<defs>${defs.join('')}</defs>` : ''}` +
        `${paper ? `<rect width="${width}" height="${height}" fill="${paper}"/>` : ''}${body.join('')}</svg>`
      );
    },
  };
}
