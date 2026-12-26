// @vitest-environment node
/**
 * The drawings. Each one is a function of time, so all of it can be read here:
 * that it draws, that its lettering stays legible and on the sheet, that it
 * loops, and that it draws the same thing twice.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { defaults, drawSvg } from '../scripts/draw-svg.mjs';
import { proofAll } from '../scripts/proof.mjs';
import { moments, reading } from '../src/kinetic/pace.js';
import { STOCKS } from '../src/kinetic/sheet.js';

const DIR = new URL('../src/kinetic/scenes/', import.meta.url);
const names = readdirSync(DIR).filter((file) => file.endsWith('.js')).map((file) => file.slice(0, -3));
const scenes = await Promise.all(names.map(async (name) => [name, (await import(`../src/kinetic/scenes/${name}.js`)).default]));

/** One moment, small, as the ink on it: how far each pixel is from the paper. */
function print(scene, t) {
  const { pixels } = new Resvg(drawSvg(scene, t), { fitTo: { mode: 'width', value: 160 } }).render();
  const paper = [1, 3, 5].map((k) => parseInt(STOCKS.light.paper.slice(k, k + 2), 16));
  return Array.from({ length: pixels.length / 4 }, (_, k) => paper.reduce((sum, v, c) => sum + Math.abs(v - pixels[4 * k + c]), 0) / 765);
}

describe('the inks', () => {
  it('are the page’s own, on both stocks', () => {
    const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
    const token = (block, name) => block.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`))?.[1];
    const light = css.slice(css.indexOf('@theme {'));
    const dark = css.slice(css.indexOf("html[data-theme='dark'] {"));
    for (const [stock, block] of [['light', light], ['dark', dark]]) {
      expect(STOCKS[stock].paper).toBe(token(block, 'washi'));
      expect(STOCKS[stock].ink).toBe(token(block, 'ink'));
      expect(STOCKS[stock].muted).toBe(token(block, 'ink-muted'));
      expect(STOCKS[stock].seal).toBe(token(block, 'seal'));
    }
  });
});

describe.each(scenes)('%s', (name, scene) => {
  it('says what it is and what is happening', () => {
    expect(scene.id).toBe(name);
    expect(scene.seconds).toBeGreaterThanOrEqual(6);
    expect(scene.seconds).toBeLessThanOrEqual(24);
    expect(scene.still).toBeGreaterThan(0);
    expect(scene.still).toBeLessThan(scene.seconds);
    expect(scene.beats.length).toBeGreaterThanOrEqual(2);
    expect(scene.beats[0].at).toBe(0);
    scene.beats.forEach(({ at, say }, k) => {
      expect(say, say).toMatch(/^[A-Z“0-9].*[.?!]$/);
      // The page keeps room for a sentence of 98 letters, in `.run__say`.
      expect(say.length, say).toBeLessThanOrEqual(88);
      expect(say, 'no dashes standing in for a sentence').not.toMatch(/—| – | -- /);
      expect(at).toBeLessThan(scene.beats[k + 1]?.at ?? scene.seconds);
    });
    expect((scene.knobs ?? []).length).toBeLessThanOrEqual(2);
    for (const { id, label, min, max, step, value } of scene.knobs ?? []) {
      expect(id && label).toBeTruthy();
      expect(value).toBeGreaterThanOrEqual(min);
      expect(value).toBeLessThanOrEqual(max);
      expect((value - min) % step).toBeCloseTo(0);
    }
  });

  it('leaves every sentence up long enough to read, and hurries none', () => {
    const all = moments(scene, 60);
    scene.beats.forEach(({ at, say }, k) => {
      const end = scene.beats[k + 1]?.at ?? scene.seconds;
      const up = all.filter((t) => t >= at && t < end).length / 60;
      // Two steps shade into one another, which may cost one of them a moment.
      expect(up, say).toBeGreaterThan(0.85 * reading(say));
      expect(up, say).toBeGreaterThan(0.99 * (end - at) - 1 / 60);
    });
    // Slowed, and never to a crawl.
    expect(all.length / 60 / scene.seconds).toBeLessThan(1.7);
  });

  it('draws at every moment, with its lettering legible and clear', () => {
    const settings = [{}, ...(scene.knobs ?? []).flatMap((knob) => [knob.min, knob.max].map((value) => ({ [knob.id]: value })))];
    for (const setting of settings) {
      const knobs = { ...defaults(scene), ...setting };
      expect(proofAll(scene, { knobs }).problems, JSON.stringify(knobs)).toEqual([]);
    }
    expect(drawSvg(scene, scene.still, { stock: 'dark' })).toContain(STOCKS.dark.ink);
  });

  it('ends where it began, so the loop has no seam', () => {
    const [first, last] = [print(scene, 0), print(scene, scene.seconds)];
    const apart = first.reduce((sum, v, k) => sum + Math.abs(v - last[k]), 0) / first.length;
    expect(apart).toBeLessThan(0.006);
  });

  it('holds a still worth looking at', () => {
    const still = print(scene, scene.still);
    expect(still.filter((v) => v > 0.08).length / still.length).toBeGreaterThan(0.06);
  });

  it('draws the same thing twice', () => {
    const t = scene.seconds * 0.61;
    expect(drawSvg(scene, t)).toBe(drawSvg(scene, t));
  });
});
