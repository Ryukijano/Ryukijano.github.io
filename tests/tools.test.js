// @vitest-environment node
/**
 * The Tools page: my own software, then other people's. That second list is
 * separate from the project catalogue. Remotion is its makers' and fframes is Dmitriy Kovalenko’s; neither
 * may gain a case study.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { allProjects } from '../src/data/portfolio.js';
import { TOOLS } from '../src/data/tools.js';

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
