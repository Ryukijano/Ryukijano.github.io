import * as kit from './geometry.js';
import { STOCKS, makeSheet } from './sheet.js';

/** More marks than this in one frame is a loop that does not end. */
const MOST = 5000;

/** A pen that writes nothing, to find out whether a program runs. */
const nowhere = () => new Proxy({}, { get: (_, key) => (key === 'measure' ? () => 0 : () => {}) });

/**
 * A `draw` made from what the reader typed, or the reason there is none. It has
 * the shared arithmetic at hand, as a scene that imports it does. One that
 * fails later, at a moment nobody tried, tells `onFault` and gives the sheet
 * back to the scene it started from.
 */
export function compile(text, scene, onFault) {
  try {
    const body = new Function(...Object.keys(kit), 's', 't', `'use strict';\n${text}`);
    const run = (s, t) => {
      let marks = 0;
      const counted = new Proxy(s, {
        get(sheet, key) {
          marks += 1;
          if (marks > MOST) throw new RangeError('that loop does not end');
          return sheet[key];
        },
      });
      body(...Object.values(kit), counted, t);
    };
    const trial = makeSheet(nowhere(), Object.keys(STOCKS)[0]);
    for (let k = 0; k <= 8; k += 1) run(trial, (scene.seconds * k) / 8);
    let failed = false;
    return {
      error: null,
      draw(s, t) {
        if (failed) return scene.draw(s, t);
        try {
          return run(s, t);
        } catch (error) {
          failed = true;
          onFault(explain(error));
          return scene.draw(s, t);
        }
      },
    };
  } catch (error) {
    return { error: explain(error) };
  }
}

const explain = (error) =>
  error instanceof EvalError
    ? 'This copy of the page may not run typed code. The one on GitHub can.'
    : `It does not run yet: ${error?.message ?? error}.`;
