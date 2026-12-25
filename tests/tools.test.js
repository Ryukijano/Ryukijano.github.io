// @vitest-environment node
/**
 * The Tools page: one drawing with the whole of its program to rewrite, then
 * other people's software. That second list is separate from the project
 * catalogue. Remotion is its makers' and fframes is Dmitriy Kovalenko’s; neither
 * may gain a case study.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DRAWINGS } from '../src/data/drawings.js';
import { allProjects } from '../src/data/portfolio.js';
import { EXAMPLE, TOOLS } from '../src/data/tools.js';

const DIST = new URL('../dist/', import.meta.url).pathname;
const page = () => {
  const file = join(DIST, 'tools.html');
  expect(existsSync(file), 'dist/tools.html is missing: run npm run build first').toBe(true);
  return readFileSync(file, 'utf8');
};

describe('other people’s software', () => {
  it('lists Remotion and fframes with a needs line, and says whose they are', () => {
    expect(TOOLS.map((tool) => tool.name)).toEqual(['Remotion', 'fframes']);
    const [remotion, fframes] = TOOLS;
    expect(remotion.href).toBe('https://www.remotion.dev');
    expect(remotion.what).toMatch(/React/);
    expect(remotion.needs).toEqual(['Node', 'a headless Chrome']);
    expect(remotion.scope).toMatch(/not mine/);
    // It is not free for everybody, and a reader may be about to use it at work.
    expect(remotion.scope).toMatch(/licence/);
    expect(fframes.href).toBe('https://github.com/dmtrKovalenko/fframes');
    expect(fframes.what).toMatch(/Rust/);
    expect(fframes.what).toMatch(/SVG/);
    expect(fframes.what).toMatch(/GPU/);
    expect(fframes.needs).toEqual(['Rust', 'ffmpeg', 'Skia’s GPU renderer']);
    expect(fframes.scope).toContain('Dmitriy Kovalenko');
    expect(fframes.scope).toMatch(/not mine/);
    for (const { name } of TOOLS) {
      const named = new RegExp(name, 'i');
      expect(allProjects().filter((project) => named.test(`${project.title} ${project.desc}`)), name).toEqual([]);
    }
  });

  it('ships both rows on /tools and nothing under /work', () => {
    const html = page();
    for (const { name, href, what, scope } of TOOLS) {
      expect(html, name).toMatch(new RegExp(`<a href="${href}" target="_blank" rel="noopener noreferrer"[^>]*>${name}</a>`));
      expect(html, name).toContain(what);
      expect(html, name).toContain(scope);
      expect(existsSync(join(DIST, `work/${name.toLowerCase()}.html`)), name).toBe(false);
    }
  });
});

describe('the program to rewrite', () => {
  const source = readFileSync(new URL(`../src/kinetic/scenes/${EXAMPLE.scene}.js`, import.meta.url), 'utf8');
  const decoded = (html) => html.replace(/&(lt|gt|quot|#x27|amp);/g, (_, name) => ({ lt: '<', gt: '>', quot: '"', '#x27': "'", amp: '&' })[name]);
  const program = (html) => decoded(html.match(/<textarea[^>]*\bid="program"[^>]*>([^]*?)<\/textarea>/)[1]);

  it('is on the page before any script, and is all of what the still was printed from', () => {
    const [, body] = source.match(/\n {2}draw\(s, t\) \{\n([^]*?)\n {2}\},\n\};\n$/);
    expect(body.split('\n').length).toBeGreaterThan(5);
    expect(program(page())).toBe(body.replace(/^ {4}/gm, ''));
  });

  it('is short enough to read beside its drawing', () => {
    // The box is as tall as the program and does not wrap it, so a longer line
    // would have to be scrolled to.
    const long = program(page()).split('\n').filter((line) => line.length >= 66);
    expect(long).toEqual([]);
  });

  it('has its drawing, its status line and its way back beside it', () => {
    const html = page();
    for (const stock of ['light', 'dark']) expect(html).toContain(`src="/assets/drawings/${EXAMPLE.scene}-${stock}.svg"`);
    expect(html).toContain(`alt="${EXAMPLE.alt}"`);
    expect(html).toMatch(/<p id="fault" role="status">Change anything\./);
    expect(html).toMatch(/<label for="program">/);
    expect(html).toMatch(/<button type="button" disabled="">Put it back<\/button>/);
  });

  it('is not one of the thirty, so it hangs nowhere else', () => {
    expect(DRAWINGS).not.toHaveProperty([EXAMPLE.scene]);
    expect(existsSync(join(DIST, `studio/${EXAMPLE.scene}.html`))).toBe(false);
  });
});
