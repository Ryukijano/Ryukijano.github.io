// @vitest-environment node
/**
 * The /figures gallery: six case-study figures kept with their captions and
 * scopes, plus three redrawn studies. A drawing hangs as its two stills, and a
 * recorded loop is held on its poster. Runs against dist/, so build first.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { drawSvg } from '../scripts/draw-svg.mjs';
import { GALLERY_CASE_STUDIES, GALLERY_STUDIES } from '../src/data/figures.js';
import { findProject, projectFigures } from '../src/data/portfolio.js';
import { STOCKS } from '../src/kinetic/sheet.js';
import { allRoutes, routeMeta } from '../src/lib/routeMeta.js';

const DIST = new URL('../dist/', import.meta.url).pathname;
const SCENES = new URL('../src/kinetic/scenes/', import.meta.url).pathname;
const page = () => readFileSync(join(DIST, 'figures.html'), 'utf8');

const cards = GALLERY_CASE_STUDIES.map(([slug, n]) => [slug, projectFigures(findProject(slug))[n - 1]]);
const drawn = cards.filter(([, figure]) => figure.kind === 'drawing');
const recorded = cards.filter(([, figure]) => figure.kind === 'image');
const stills = (scene) => Object.keys(STOCKS).map((stock) => `/assets/drawings/${scene}-${stock}.svg`);

describe('the /figures route', () => {
  it('is a canonical route with its own title', () => {
    expect(allRoutes()).toContain('/figures');
    expect(routeMeta('/figures').canonical).toBe('/figures');
    expect(routeMeta('/figures').title).toMatch(/^Pinned figures/);
  });

  it('is prerendered and listed in the sitemap', () => {
    expect(existsSync(join(DIST, 'figures.html')), 'dist/figures.html is missing — build first').toBe(true);
    expect(readFileSync(join(DIST, 'sitemap.xml'), 'utf8')).toContain(
      '<loc>https://ryukijano.github.io/figures</loc>',
    );
  });

  it('is reachable from the Playground, which is in the site nav', () => {
    const playground = readFileSync(join(DIST, 'playground.html'), 'utf8');
    const main = playground.slice(playground.indexOf('<main'), playground.indexOf('</main>'));
    expect(main).toContain('href="/figures"');
    const nav = page().slice(page().indexOf('<nav'), page().indexOf('</nav>'));
    expect(nav).toContain('href="/playground"');
  });
});

describe('the six case-study cards', () => {
  it('names six real figures from six real projects', () => {
    expect(GALLERY_CASE_STUDIES).toHaveLength(6);
    for (const [slug, n] of GALLERY_CASE_STUDIES) {
      const project = findProject(slug);
      expect(project, slug).toBeTruthy();
      expect(projectFigures(project)[n - 1], `${slug} figure ${n}`).toBeTruthy();
    }
    // Six projects, not one project six times.
    expect(new Set(GALLERY_CASE_STUDIES.map(([slug]) => slug)).size).toBe(6);
  });

  it('hangs each as a still, never a loop mid-frame', () => {
    const html = page();
    expect(drawn.length + recorded.length).toBe(6);
    // Both ways of hanging one are here, or half of this test says nothing.
    expect(drawn.length).toBeGreaterThan(0);
    expect(recorded.length).toBeGreaterThan(0);
    for (const [slug, { scene }] of drawn) {
      expect(html, slug).toContain(`data-drawing="${scene}"`);
      for (const still of stills(scene)) expect(html, slug).toContain(`src="${still}"`);
    }
    for (const [slug, { src, poster }] of recorded) {
      expect(html, slug).toContain(`src="${poster ?? src}"`);
      // Only the drawings move here, so a loop is not even offered.
      if (poster) expect(html, slug).not.toContain(`src="${src}"`);
    }
    expect(html).not.toMatch(/\.gif"/);
    expect(html).not.toContain('<video');
    expect(html).not.toContain('plate__play');
  });

  it('gives every drawing a transport and a way to the studio, and no capture one', () => {
    const html = page();
    const running = [...html.matchAll(/data-drawing="([\w-]+)"/g)].map((m) => m[1]);
    expect(running).toEqual([...drawn.map(([, { scene }]) => scene), ...GALLERY_STUDIES.map(({ scene }) => scene)]);
    expect(html.match(/<input[^>]*type="range"/g)).toHaveLength(running.length);
    for (const scene of running) expect(html, scene).toContain(`href="/studio/${scene}"`);
  });

  it('keeps every caption and scope line word for word', () => {
    const html = page();
    for (const [slug, n] of GALLERY_CASE_STUDIES) {
      const figure = projectFigures(findProject(slug))[n - 1];
      expect(html, `${slug} caption`).toContain(figure.caption);
      expect(html, `${slug} scope`).toContain(figure.scope);
    }
  });

  it('links every card back to its case study', () => {
    const html = page();
    for (const [slug] of GALLERY_CASE_STUDIES) {
      expect(html, slug).toContain(`href="/work/${slug}"`);
    }
  });

  it('ships no heavy still', () => {
    const CAP = 700_000;
    const DRAWN_CAP = 20_000; // gzip, which is how an SVG crosses the wire
    for (const [slug, { src, poster }] of recorded) {
      const file = join(DIST, (poster ?? src).slice(1));
      expect(existsSync(file), slug).toBe(true);
      expect(statSync(file).size, slug).toBeLessThan(CAP);
    }
    for (const scene of [...drawn.map(([, figure]) => figure.scene), ...GALLERY_STUDIES.map((study) => study.scene)]) {
      for (const still of stills(scene)) {
        const file = join(DIST, still.slice(1));
        expect(existsSync(file), still).toBe(true);
        expect(gzipSync(readFileSync(file)).length, still).toBeLessThan(DRAWN_CAP);
      }
    }
  });
});

describe('the three studies', () => {
  it('caption each as a redrawn study, never a result', () => {
    expect(GALLERY_STUDIES).toHaveLength(3);
    const html = page();
    for (const { scene, caption, scope, alt } of GALLERY_STUDIES) {
      expect(caption, scene).toMatch(/redrawn from a reference picture/);
      expect(scope, scene).toMatch(/Not a result/);
      expect(html, scene).toContain(caption);
      expect(html, scene).toContain(scope);
      expect(html, scene).toContain(alt);
    }
  });

  it('are printed in ink and paper only, and the program names no colour', async () => {
    const parts = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
    /** How far a colour is from the nearest tone between the paper and the ink. */
    const off = (hex, { paper, ink }) => {
      const [c, from, to] = [hex, paper, ink].map(parts);
      const k = (c[0] - from[0]) / (to[0] - from[0]);
      return Math.max(...c.map((v, n) => Math.abs(v - (from[n] + k * (to[n] - from[n])))), 255 * Math.max(0, -k, k - 1));
    };
    for (const { scene: id } of GALLERY_STUDIES) {
      const source = readFileSync(join(SCENES, `${id}.js`), 'utf8');
      expect(source, id).not.toMatch(/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|ok|color)[a-z-]*\(/i);
      const { default: scene } = await import(`../src/kinetic/scenes/${id}.js`);
      for (const [stock, inks] of Object.entries(STOCKS)) {
        const colours = new Set(drawSvg(scene, scene.still, { stock }).match(/#[0-9a-f]{6}\b/g));
        // The picked-out line is in softer ink. The seal marks an answer, and a
        // study has none.
        expect(colours, `${id} on ${stock}`).toContain(inks.muted);
        expect(colours, `${id} on ${stock}`).not.toContain(inks.seal);
        for (const plain of ['muted', 'faint']) colours.delete(inks[plain]);
        const strays = [...colours].filter((hex) => off(hex, inks) > 1.5);
        expect(strays, `${id} on ${stock}`).toEqual([]);
      }
    }
  });

  it('say above the program how each was drawn, under the numeral in its caption', () => {
    for (const { scene, caption } of GALLERY_STUDIES) {
      const [, numeral] = caption.match(/^Study (I+): /);
      const [, note] = readFileSync(join(SCENES, `${scene}.js`), 'utf8').match(/\/\*\*\n([^]*?)\*\//);
      expect(note, scene).toMatch(new RegExp(`^ \\* Study ${numeral}\\. [A-Z]`));
      expect(note.length, scene).toBeGreaterThan(120);
    }
  });
});
