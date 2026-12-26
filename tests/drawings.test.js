// @vitest-environment node
/**
 * The register of drawings against everything that hangs from it: the programs,
 * the stills the build prints, the case studies, the studio and the wall. What
 * a program draws is held to account in kinetic.test.js; this file is about
 * nothing going missing between a program and a page. Runs against dist/, so
 * build first.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drawSvg } from '../scripts/draw-svg.mjs';
import { DRAWINGS, drawing } from '../src/data/drawings.js';
import { GALLERY_STUDIES } from '../src/data/figures.js';
import { allProjects, projectFigures } from '../src/data/portfolio.js';
import { EXAMPLE } from '../src/data/tools.js';
import { STOCKS } from '../src/kinetic/sheet.js';

const DIST = new URL('../dist/', import.meta.url).pathname;
const SCENES = new URL('../src/kinetic/scenes/', import.meta.url).pathname;
const programs = readdirSync(SCENES).map((file) => file.replace(/\.js$/, ''));
const hung = Object.entries(DRAWINGS);
const studies = GALLERY_STUDIES.map(({ scene }) => scene);

const page = (path) => {
  const file = join(DIST, `${path}.html`);
  expect(existsSync(file), `dist/${path}.html is missing: run npm run build first`).toBe(true);
  return readFileSync(file, 'utf8');
};
const escaped = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');

describe('the register', () => {
  it('has an entry for every program but the one on the Tools page, and no other', () => {
    // One over a multiple of 2, 3, 5 and 6: the wall's last row is one drawing and an invitation.
    expect(hung.length % 30).toBe(1);
    expect([...Object.keys(DRAWINGS), EXAMPLE.scene].sort()).toEqual(programs.sort());
    expect(EXAMPLE.scene).toBe('sunrise');
    for (const words of [EXAMPLE.name, EXAMPLE.alt]) expect(words).toMatch(/\S/);
  });

  it.each(hung)('%s says what it is called, what it shows and what it may claim', async (id, { turns = 0, ...words }) => {
    // Room is kept on the page for its knobs before the program that has them is there.
    const { default: scene } = await import(`../src/kinetic/scenes/${id}.js`);
    expect(turns).toBe(scene.knobs?.length ?? 0);
    expect(Object.keys(words).sort()).toEqual(['alt', 'caption', 'name', 'scope']);
    // A name is a title, short enough for a tile on the wall.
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
    Object.keys(STOCKS).flatMap((stock) => (DRAWINGS[id] ? [false, true] : [false]).map((small) => ({ stock, small, file: `${id}-${stock}${small ? '-small' : ''}.svg` })));

  it('are printed four for each drawing, two stocks by two sizes, and none for nothing', () => {
    // The example hangs on no wall, so nobody ever sees it small.
    const wanted = programs.flatMap((id) => settings(id).map(({ file }) => file));
    expect(wanted).toHaveLength(4 * hung.length + 2);
    expect(readdirSync(FOLDER).sort()).toEqual(wanted.sort());
  });

  it.each(programs)('%s is the program at its still, on the paper of the page', async (id) => {
    const { default: scene } = await import(`../src/kinetic/scenes/${id}.js`);
    for (const { stock, small, file } of settings(id)) {
      const svg = readFileSync(join(FOLDER, file), 'utf8');
      // The still is what everyone sees first, so it may never fall a build behind.
      expect(svg === drawSvg(scene, scene.still, { stock, small }), `${file} is not what the program draws now`).toBe(true);
      expect(svg, file).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="640" height="400" viewBox="0 0 640 400">/);
      expect(svg, file).toContain(`<rect width="640" height="400" fill="${STOCKS[stock].paper}"/>`);
      // A picture in an <img> may load no font and no other file.
      expect(svg, file).not.toMatch(/<text|<image|<style|href="(?!#)/);
    }
  });

  it('share no colour between the two stocks, so nothing is stuck on one of them', async () => {
    for (const id of programs) {
      const colours = ({ file }) => new Set(readFileSync(join(FOLDER, file), 'utf8').match(/#[0-9a-f]{6}\b/g));
      const [light, dark] = settings(id).filter(({ small }) => !small).map(colours);
      expect(light.size, id).toBeGreaterThan(1);
      expect([...light].filter((hex) => dark.has(hex)), id).toEqual([]);
    }
  });
});

describe('where they hang', () => {
  const homes = allProjects().flatMap((project) => projectFigures(project).filter(({ kind }) => kind === 'drawing').map(({ scene }) => [scene, project]));

  it('is one case study each, and the gallery for the three studies', () => {
    expect(homes.map(([scene]) => scene).sort()).toEqual(Object.keys(DRAWINGS).filter((id) => !studies.includes(id)).sort());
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
    expect(html).toContain(`href="/studio/${id}"`);
  });

  it('each has the studio’s bench to itself, with its words and the way back', () => {
    for (const [id, words] of hung) {
      const html = page(`studio/${id}`);
      const [bench, wall] = [html.indexOf('class="bench"'), html.indexOf('class="wall"')];
      const table = html.slice(bench, wall);
      expect(table, id).toContain(`data-drawing="${id}"`);
      expect(table, id).toContain(`<h2>${words.name}</h2>`);
      expect(table, id).toContain(escaped(words.caption));
      expect(table, id).toContain(escaped(words.scope));
      expect(table, id).toContain(`/src/kinetic/scenes/${id}.js`);
      const home = homes.find(([scene]) => scene === id)?.[1];
      if (home) expect(table, id).toContain(`href="/work/${home.slug}"`);
      else expect(table, id).not.toContain('href="/work/');
    }
    // With none asked for, the bench has the first.
    expect(page('studio')).toContain(`data-drawing="${hung[0][0]}"`);
  });

  it('and all of them are on the wall, in order, in the studio', () => {
    const tiles = (html) => [...html.slice(html.indexOf('<ul role="list" class="wall')).matchAll(/<a href="\/studio\/([\w-]+)"([^>]*)>/g)].slice(0, hung.length);
    const names = (html) => tiles(html).map(([, id]) => id);
    for (const path of ['studio', ...hung.map(([id]) => `studio/${id}`)]) {
      expect(names(page(path)), path).toEqual(Object.keys(DRAWINGS));
    }
    const current = (html) => tiles(html).filter(([, , rest]) => rest.includes('aria-current="page"')).map(([, id]) => id);
    // The bare address opens on the first drawing.
    expect(current(page('studio'))).toEqual([Object.keys(DRAWINGS)[0]]);
    expect(current(page('studio/grover'))).toEqual(['grover']);
    const wall = page('studio');
    for (const [id] of hung) expect(wall, id).toContain(`src="/assets/drawings/${id}-light-small.svg" alt=""`);
  });

  it('the 404 borrows a study, and says that it is decoration', () => {
    const html = page('404');
    const [, id] = html.match(/src="\/assets\/drawings\/([\w-]+)-light\.svg"/);
    expect(studies).toContain(id);
    expect(homes.some(([scene]) => scene === id)).toBe(false);
    expect(html).toContain('Decoration, not a result.');
  });
});
