/** What the specs share about figures that draw themselves. */
import { Buffer } from 'node:buffer';
import { expect } from '@playwright/test';

/** The controls under a drawing, by the drawing's name. */
export function transport(page, name) {
  const slider = page.getByRole('slider', { name: `Drag through: ${name}`, exact: true });
  const run = page.locator('.run', { has: slider });
  return {
    run,
    slider,
    button: run.getByRole('button'),
    said: run.locator('.run__say'),
    /** Where the playhead is, in seconds. */
    at: async () => Number(await slider.inputValue()),
  };
}

/** The sentence a drawing says at `t`, out of its own list. */
export const stepAt = ({ beats }, t) => beats.findLast(({ at }) => at <= t).say;

/**
 * Waits for the page as it ends up: the fonts in, and the program of the first
 * live figure as well, which brings its steps and its knobs with it. A program
 * is only fetched within a screen of the reader, so this goes there.
 */
export async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  const run = page.locator('.run').first();
  if (!(await run.count())) return;
  await run.scrollIntoViewIfNeeded();
  // The slider is made anew when the program comes, so it is looked up again.
  await expect(run.locator('.run__rule input')).toBeEnabled();
}

/** Holds a file back, as a slow line would, until it is told to let it go. */
export async function hold(page, file) {
  let send;
  const held = new Promise((done) => (send = done));
  const asked = page.waitForRequest(file);
  // Nobody has to wait for the request, and one that never comes is not a fault.
  asked.catch(() => {});
  await page.route(file, async (route) => {
    await held;
    await route.continue();
  });
  return { asked, send };
}

const url = (bytes, type) => `data:image/${type};base64,${Buffer.from(bytes).toString('base64')}`;

/** A PNG, opened in the page so that it can be read as a canvas is. */
export const opened = (page, png) =>
  page.evaluateHandle(async (src) => {
    const picture = Object.assign(new Image(), { src });
    await picture.decode();
    return picture;
  }, url(png, 'png'));

/**
 * A canvas as cells of grey, 16 across and each the average of what is in it,
 * and an SVG beside it. That is drawn at the size the canvas is, because lines
 * closer than a pixel come out as another grey at every size.
 */
const read = (canvas, svg = null) =>
  canvas.evaluate(async (el, src) => {
    const { width, height } = el;
    const across = 16;
    const down = Math.round((across * height) / width);
    const ctx = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true });
    const cells = (source) => {
      ctx.drawImage(source, 0, 0, width, height);
      const { data } = ctx.getImageData(0, 0, width, height);
      const [sum, count] = [0, 0].map(() => Array(across * down).fill(0));
      for (let k = 0; k < width * height; k += 1) {
        const cell = Math.floor((Math.floor(k / width) * down) / height) * across + Math.floor(((k % width) * across) / width);
        sum[cell] += data[4 * k + 1];
        count[cell] += 1;
      }
      return sum.map((total, cell) => total / count[cell]);
    };
    // The canvas first, because it may be playing.
    const live = cells(el);
    if (!src) return [live];
    const still = Object.assign(new Image(), { src });
    await still.decode();
    return [live, cells(still)];
  }, svg && url(svg, 'svg+xml'));

const apart = (one, other) => Math.max(...one.map((grey, cell) => Math.abs(grey - other[cell])));

/** What is on a canvas now. */
export const picture = async (canvas) => (await read(canvas))[0];

/** How far a canvas is by now from a picture of it, out of 255. */
export const since = async (canvas, before) => apart(before, await picture(canvas));

/**
 * How far a canvas is from an SVG of it, out of 255. The two are never the same
 * to the pixel, because an SVG rounds in its own way. One moment of a drawing
 * comes to 4 at the most, and two that are half a second apart to 12 or more.
 */
export const off = async (canvas, svg) => apart(...(await read(canvas, svg)));
export const SAME = 8;
