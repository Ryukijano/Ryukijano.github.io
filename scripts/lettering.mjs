/**
 * Lettering as outlines, for renderers that have no fonts: resvg cannot read
 * the site's woff2 files, and an SVG in an <img> may not load any.
 */
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const fontkit = createRequire(import.meta.url)('fontkit');
const open = (name) => fontkit.openSync(join(resolve(import.meta.dirname, '..'), 'public', 'fonts', `${name}.woff2`));

const files = {
  mono: open('ibm-plex-mono-400'),
  sans: open('ibm-plex-sans-400'),
  'sans italic': open('ibm-plex-sans-italic-400'),
  serif: open('source-serif-4-upright-var'),
  'serif italic': open('source-serif-4-italic'),
};
const cuts = new Map();

function cutFor({ face, weight, italic, size }) {
  const file = files[italic ? `${face} italic` : face] ?? files[face];
  if (face !== 'serif' || italic) return [file, face + (italic ? 'i' : '')];
  // The browser sets the optical size from the font size; so does this.
  const axes = { wght: weight, opsz: Math.min(60, Math.max(8, Math.round(size))) };
  const key = `serif${axes.wght}-${axes.opsz}`;
  if (!cuts.has(key)) cuts.set(key, file.getVariation(axes));
  return [cuts.get(key), key];
}

export function letter(string, style) {
  const [font, name] = cutFor(style);
  const missing = [...string].filter((c) => !font.hasGlyphForCodePoint(c.codePointAt(0)));
  if (missing.length) throw new Error(`the site’s ${style.face} face has no ${missing.join(' ')} (in “${string}”)`);
  const scale = style.size / font.unitsPerEm;
  const run = font.layout(string);
  let dx = 0;
  const glyphs = run.glyphs.map((glyph, k) => {
    const place = { key: `${name}-${glyph.id}`, d: glyph.path.toSVG(), scale, dx };
    dx += run.positions[k].xAdvance * scale;
    return place;
  });
  return { width: dx, glyphs };
}
