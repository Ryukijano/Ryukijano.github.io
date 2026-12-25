import * as kit from './geometry.js';
import { STOCKS, makeSheet } from './sheet.js';

/** More marks than this in one frame is a loop that does not end. */
const MOST = 5000;

/** And more turns than this of any loop, whatever it draws. */
const ROUNDS = 200_000;

/**
 * The same program with every loop counted, so that one without an end is
 * stopped before it takes the page with it. Strings and comments are passed
 * over, and `for … of` ends by itself.
 */
function counted(text) {
  const parts = /(['"`])(?:\\[^]|(?!\1)[^\\])*\1|\/\/.*|\/\*[^]*?\*\/|\bwhile\s*\(|\bfor\s*\(/g;
  let out = '';
  let from = 0;
  for (const { 0: found, index } of text.matchAll(parts)) {
    let at = index + found.length;
    if (at <= from) continue;
    if (found.startsWith('while')) {
      out += `${text.slice(from, at)}round(), `;
      from = at;
    } else if (found.startsWith('for')) {
      // The step of a `for`, after its second semicolon.
      let [deep, halves] = [0, 0];
      for (; at < text.length && deep >= 0 && halves < 2; at += 1) {
        if ('([{'.includes(text[at])) deep += 1;
        else if (')]}'.includes(text[at])) deep -= 1;
        else if (text[at] === ';' && deep === 0) halves += 1;
      }
      if (halves < 2) continue;
      out += `${text.slice(from, at)}round()${/^\s*\)/.test(text.slice(at)) ? '' : ', '}`;
      from = at;
    }
  }
  return out + text.slice(from);
}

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
    const body = new Function(...Object.keys(kit), 's', 't', 'round', `'use strict';\n${counted(text)}`);
    const run = (s, t) => {
      let marks = 0;
      let rounds = 0;
      const round = () => {
        rounds += 1;
        if (rounds > ROUNDS) throw new RangeError('that loop does not end');
      };
      const sheet = new Proxy(s, {
        get(target, key) {
          marks += 1;
          if (marks > MOST) throw new RangeError('that loop does not end');
          return target[key];
        },
      });
      body(...Object.values(kit), sheet, t, round);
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
