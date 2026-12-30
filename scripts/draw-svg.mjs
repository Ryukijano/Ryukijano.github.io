/** One moment of a drawing as an SVG file, lettering outlined. */
import { H, W } from '../src/kinetic/geometry.js';
import { STOCKS, makeSheet } from '../src/kinetic/sheet.js';
import { svgSurface } from '../src/kinetic/svg.js';
import { letter } from './lettering.mjs';

export const defaults = (scene) => Object.fromEntries((scene.knobs ?? []).map((knob) => [knob.id, knob.value]));

/** What `setup` gave for the last setting of each drawing's knobs, as on the page. */
const ready = new WeakMap();
export function prepare(scene, knobs) {
  const setting = JSON.stringify(knobs);
  if (ready.get(scene)?.setting !== setting) ready.set(scene, { setting, data: scene.setup?.(knobs) });
  return ready.get(scene).data;
}

export function drawSvg(scene, t, { stock = 'light', knobs = defaults(scene) } = {}) {
  const surface = svgSurface({ letter });
  scene.draw(makeSheet(surface, stock), t, prepare(scene, knobs), knobs);
  return surface.svg({ width: W, height: H, paper: STOCKS[stock].paper });
}
