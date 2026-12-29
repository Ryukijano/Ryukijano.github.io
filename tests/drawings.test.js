// @vitest-environment node
/**
 * The register of drawings against everything that hangs from it: the programs,
 * the stills the build prints and the case studies. What a program draws is held to account in kinetic.test.js; this file is about
 * nothing going missing between a program and a page. Runs against dist/, so
 * build first.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drawSvg } from '../scripts/draw-svg.mjs';
import { DRAWINGS, drawing } from '../src/data/drawings.js';
import { allProjects, projectFigures } from '../src/data/portfolio.js';
import { STOCKS } from '../src/kinetic/sheet.js';

const DIST = new URL('../dist/', import.meta.url).pathname;
const SCENES = new URL('../src/kinetic/scenes/', import.meta.url).pathname;
const programs = readdirSync(SCENES).map((file) => file.replace(/\.js$/, ''));
const hung = Object.entries(DRAWINGS);

const page = (path) => {
  const file = join(DIST, `${path}.html`);
  expect(existsSync(file), `dist/${path}.html is missing: run npm run build first`).toBe(true);
  return readFileSync(file, 'utf8');
};
const escaped = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');

describe('the register', () => {
  it('has an entry for every program, and no other', () => {
    expect(Object.keys(DRAWINGS).sort()).toEqual(programs.sort());
  });

  it.each(hung)('%s says what it is called, what it shows and what it may claim', async (id, { turns = 0, ...words }) => {
    // Room is kept on the page for its knobs before the program that has them is there.
    const { default: scene } = await import(`../src/kinetic/scenes/${id}.js`);
    expect(turns).toBe(scene.knobs?.length ?? 0);
    expect(Object.keys(words).sort()).toEqual(['alt', 'caption', 'name', 'scope']);
    // A name is a title, short enough to be read out before a slider.
    expect(words.name).toMatch(/^[A-Z][^.]{3,22}$/);
    for (const part of ['alt', 'caption', 'scope']) {
      expect(words[part], part).toMatch(/^[A-Z].*\.$/);
      expect(words[part], part).not.toMatch(/—| – | -- | {2}|\n/);
    }
    // Someone who cannot see it is told what is there, not that there is a picture.
    expect(words.alt.length).toBeGreaterThan(100);
    expect(words.alt).not.toMatch(/\b(?:image|animation|drawing|illustration|figure) (?:of|showing|shows)\b/i);
    expect(drawing(id)).toEqual({ kind: 'drawing', scene: id, width: 640, height: 400, ...DRAWINGS[id] });
  });

  it('gives no two drawings the same words', () => {
    for (const part of ['name', 'alt', 'caption']) {
      expect(new Set(hung.map(([, words]) => words[part])).size, part).toBe(hung.length);
    }
  });
});

describe('the stills', () => {
  const FOLDER = join(DIST, 'assets/drawings');
  const settings = (id) =>
    Object.keys(STOCKS).map((stock) => ({ stock, file: `${id}-${stock}.svg` }));

  it('are printed two for each drawing, one on each stock, and none for nothing', () => {
    const wanted = programs.flatMap((id) => settings(id).map(({ file }) => file));
    expect(wanted).toHaveLength(2 * hung.length);
    expect(readdirSync(FOLDER).sort()).toEqual(wanted.sort());
  });

  it.each(programs)('%s is the program at its still, on the paper of the page', async (id) => {
    const { default: scene } = await import(`../src/kinetic/scenes/${id}.js`);
    for (const { stock, file } of settings(id)) {
      const svg = readFileSync(join(FOLDER, file), 'utf8');
      // The still is what everyone sees first, so it may never fall a build behind.
      expect(svg === drawSvg(scene, scene.still, { stock }), `${file} is not what the program draws now`).toBe(true);
      expect(svg, file).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="640" height="400" viewBox="0 0 640 400">/);
      expect(svg, file).toContain(`<rect width="640" height="400" fill="${STOCKS[stock].paper}"/>`);
      // A picture in an <img> may load no font and no other file.
      expect(svg, file).not.toMatch(/<text|<image|<style|href="(?!#)/);
    }
  });

  it('share no colour between the two stocks, so nothing is stuck on one of them', async () => {
    for (const id of programs) {
      const colours = ({ file }) => new Set(readFileSync(join(FOLDER, file), 'utf8').match(/#[0-9a-f]{6}\b/g));
      const [light, dark] = settings(id).map(colours);
      expect(light.size, id).toBeGreaterThan(1);
      expect([...light].filter((hex) => dark.has(hex)), id).toEqual([]);
    }
  });
});

describe('where they hang', () => {
  const homes = allProjects().flatMap((project) => projectFigures(project).filter(({ kind }) => kind === 'drawing').map(({ scene }) => [scene, project]));

  it('is one case study each', () => {
    expect(homes.map(([scene]) => scene).sort()).toEqual(Object.keys(DRAWINGS).sort());
  });

  it.each(homes)('%s is on its page as a picture before any script runs', (id, project) => {
    const html = page(`work/${project.slug}`);
    const box = html.slice(html.indexOf(`data-drawing="${id}"`), html.indexOf('</div>', html.indexOf(`data-drawing="${id}"`)));
    const { alt, caption, scope } = DRAWINGS[id];
    for (const stock of Object.keys(STOCKS)) {
      // Lazy and sized, so it costs nothing until it is wanted and moves nothing when it comes.
      expect(box).toMatch(new RegExp(`<img class="drawing__still ink__still--${stock}" src="/assets/drawings/${id}-${stock}\\.svg" alt="[^"]+" width="640" height="400" loading="lazy" decoding="async"/>`));
    }
    expect(box.split(`alt="${escaped(alt)}"`)).toHaveLength(3);
    expect(box).not.toContain('<canvas');
    expect(html).toContain(escaped(caption));
    expect(html).toContain(escaped(scope));
  });
});
