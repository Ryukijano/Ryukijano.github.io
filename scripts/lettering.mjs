/**
 * Lettering as outlines, for renderers that have no fonts: resvg cannot read
 * the site's woff2 files, and an SVG in an <img> may not load any.
 */
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const fontkit = createRequire(import.meta.url)('fontkit');
const open = (file) => fontkit.openSync(resolve(import.meta.dirname, `${file}.woff2`));
const site = '../public/fonts';

// The upright serif is one variable file on the site, and fontkit cannot cut a
// weight from a woff2. These two were cut from it with fontTools' instancer: 400
// at an optical size of 24, and 600 at 48.
const files = {
  mono: open(`${site}/ibm-plex-mono-400`),
  sans: open(`${site}/ibm-plex-sans-400`),
  'sans italic': open(`${site}/ibm-plex-sans-italic-400`),
  serif: open('fonts/source-serif-4-400'),
  'serif bold': open('fonts/source-serif-4-600'),
  'serif italic': open(`${site}/source-serif-4-italic`),
};

export function letter(string, { face, weight, italic, size }) {
  const cut = `${face}${italic ? ' italic' : ''}${weight > 400 ? ' bold' : ''}`;
  const font = files[cut];
  if (!font) throw new Error(`the site has no ${cut} face (for “${string}”)`);
  const missing = [...string].filter((c) => !font.hasGlyphForCodePoint(c.codePointAt(0)));
  if (missing.length) throw new Error(`the site’s ${cut} face has no ${missing.join(' ')} (in “${string}”)`);
  const scale = size / font.unitsPerEm;
  const run = font.layout(string);
  let dx = 0;
  const glyphs = run.glyphs.map((glyph, k) => {
    const place = { key: `${cut}-${glyph.id}`, d: glyph.path.toSVG(), scale, dx };
    dx += run.positions[k].xAdvance * scale;
    return place;
  });
  return { width: dx, glyphs };
}
