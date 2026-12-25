/** One moment of a drawing as an SVG file, lettering outlined. */
import { H, W } from '../src/kinetic/geometry.js';
import { STOCKS, makeSheet } from '../src/kinetic/sheet.js';
import { svgSurface } from '../src/kinetic/svg.js';
import { letter } from './lettering.mjs';

export const defaults = (scene) => Object.fromEntries((scene.knobs ?? []).map((knob) => [knob.id, knob.value]));

export function drawSvg(scene, t, { stock = 'light', small = false, knobs = defaults(scene) } = {}) {
  const surface = svgSurface({ letter });
  const s = makeSheet(surface, stock, small ? { heavy: 1.8, quiet: true } : {});
  const place = (small && scene.small) || {};
  s.group(place, () => scene.draw(s, t, scene.setup?.(knobs), knobs));
  return surface.svg({ width: W, height: H, paper: STOCKS[stock].paper });
}
