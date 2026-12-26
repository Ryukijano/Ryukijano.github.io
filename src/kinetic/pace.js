/**
 * How fast a drawing goes by. A scene is written in its own time, and some of
 * its steps are over before their sentence can be read. Such a step is slowed
 * until it can be, and no step is ever hurried. The page, the films it takes
 * and the ones Remotion renders all keep to this, so they stay in step.
 */
import { clamp, lerp } from './geometry.js';

/** A comfortable pace for captions: seventeen letters a second, and half a second to find them. */
export const reading = (say) => 0.5 + say.length / 17;
/** Two steps shade into one another over this much of the drawing's time. */
const SHADE = 0.4;

/** Seconds of the drawing to one second of the reader's, at any moment of it. */
export function pace({ seconds, beats }) {
  const ends = [...beats.slice(1).map(({ at }) => at), seconds];
  const rates = beats.map(({ at, say }, k) => Math.min(1, (ends[k] - at) / reading(say)));
  return (t) => {
    const k = Math.max(0, beats.findLastIndex(({ at }) => at <= t));
    const [before, now, after] = [-1, 0, 1].map((step) => rates.at((k + step) % rates.length));
    const start = lerp(before, now, clamp(0.5 + (t - beats[k].at) / SHADE));
    return start + lerp(after, now, clamp(0.5 + (ends[k] - t) / SHADE)) - now;
  };
}

/** Every moment of one loop, at so many frames a second. */
export function moments(scene, fps) {
  const rate = pace(scene);
  const all = [];
  for (let t = 0; t < scene.seconds; t += rate(t) / fps) all.push(t);
  return all;
}

/** How long one loop takes to watch, in seconds. */
export const watching = (scene) => moments(scene, 30).length / 30;
