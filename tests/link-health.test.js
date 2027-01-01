// @vitest-environment node
/**
 * Every internal link the site emits must land on a real page.
 *
 * This is the single highest-value assertion in the suite, because the repo's
 * actual editing activity is content: renaming a project changes its URL, and
 * PersonaPage derives /work/<slug> from projectSlug(title) independently of
 * allProjects(), so the two can drift apart with nothing to say so. It also
 * catches slug collisions, where findProject() returns the first match and the
 * second project becomes quietly unreachable.
 *
 * It runs against dist/, so it checks the artifact that actually ships rather
 * than a model of it. Run `npm run build` first.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { DIRECTIONS } from '../src/data/directions.js';
import { QUESTIONS } from '../src/data/questions.js';
import { DRAWINGS } from '../src/data/drawings.js';
import { PLATE } from '../src/data/plate.js';
import { PRINTS, PROJECT_PRINTS } from '../src/data/prints.js';
import { SELECTED } from '../src/data/selected.js';
import { MILESTONES } from '../src/data/publications.js';
import { KINDS, SUBJECTS, SUBJECT_BY_OLD_SLUG, allProjects, findProject, projectFigures, projectSlug } from '../src/data/portfolio.js';
import { OG_IMAGE, OG_OWN, ORIGIN, allRoutes, routeMeta } from '../src/lib/routeMeta.js';

const ROOT = new URL('../', import.meta.url).pathname;
const DIST = join(ROOT, 'dist/');

const walk = (dir) =>
  readdirSync(dir).flatMap((e) => {
    const p = join(dir, e);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

let pages;

beforeAll(() => {
  if (!existsSync(DIST)) throw new Error('dist/ is missing — run `npm run build` first');
  pages = walk(DIST)
    .filter((f) => f.endsWith('.html'))
    .map((f) => ({ file: f.slice(DIST.length), html: readFileSync(f, 'utf8') }));
  // Anti-vacuity: every route, the 404, and /work again as a directory index.
  expect(pages).toHaveLength(allRoutes().length + 2);
});

/** A route resolves if the prerender step wrote a file for it. */
function resolves(path) {
  const clean = path.split(/[?#]/)[0].replace(/\/$/, '') || '/';
  if (clean === '/') return existsSync(join(DIST, 'index.html'));
  return (
    existsSync(join(DIST, `${clean.slice(1)}.html`)) ||
    existsSync(join(DIST, clean.slice(1), 'index.html')) ||
    existsSync(join(DIST, clean.slice(1))) // static files: /seal.svg, the CV
  );
}

describe('internal links', () => {
  it('every href on every page lands on a real file', () => {
    const broken = [];
    for (const { file, html } of pages) {
      for (const m of html.matchAll(/href="(\/[^"#]*)"/g)) {
        if (!resolves(m[1])) broken.push(`${file} -> ${m[1]}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('every slug is the one its title gives', () => {
    const drifted = allProjects().filter((p) => projectSlug(p.title) !== p.slug);
    expect(drifted.map((p) => p.title)).toEqual([]);
  });

  it('every project slug round-trips through findProject', () => {
    const missing = allProjects().filter((p) => findProject(p.slug)?.slug !== p.slug);
    expect(missing.map((p) => p.title)).toEqual([]);
  });

  it('no two projects collide on a slug', () => {
    // findProject returns the FIRST match, so a collision silently shadows the
    // second project everywhere it is linked.
    const slugs = allProjects().map((p) => p.slug);
    expect(slugs.length).toBe(new Set(slugs).size);
  });

  it('no slug is empty', () => {
    // A title with no [a-z0-9] slugs to '', whose link is /work/ -- which
    // normalises to the catalogue, so the project becomes unreachable.
    expect(allProjects().filter((p) => !p.slug).map((p) => p.title)).toEqual([]);
  });

  it('files each project under one subject, and lists that subject first', () => {
    const known = SUBJECTS.map(({ id }) => id);
    for (const p of allProjects()) {
      expect(findProject(projectSlug(p.title)).subject, p.title).toBe(p.subject);
      expect(p.subjects[0], p.title).toBe(p.subject);
      expect(new Set(p.subjects).size, p.title).toBe(p.subjects.length);
      expect(known, p.title).toEqual(expect.arrayContaining(p.subjects));
    }
  });
});

describe('static assets the pages reference', () => {
  it('every asset referenced from a page exists in dist/', () => {
    const missing = new Set();
    for (const { html } of pages) {
      for (const m of html.matchAll(/(?:src|href)="(\/[^"]+\.(?:jpe?g|png|webp|avif|svg|pdf|css|js|woff2?))"/g)) {
        if (!existsSync(join(DIST, m[1].slice(1)))) missing.add(m[1]);
      }
      for (const m of html.matchAll(/(\/[^\s",]+\.(?:webp|avif|jpe?g|png))\s+\d+w/g)) {
        if (!existsSync(join(DIST, m[1].slice(1)))) missing.add(m[1]);
      }
    }
    expect([...missing]).toEqual([]);
  });

  it('the CV is a real PDF', () => {
    const cv = join(DIST, 'resume/Gyanateet_Dutta_Resume_updated.pdf');
    expect(existsSync(cv)).toBe(true);
    expect(readFileSync(cv).subarray(0, 4).toString()).toBe('%PDF');
  });

});

describe('the picture a shared link carries', () => {
  const meta = (html, name) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)">`))?.[1];
  const cardOf = (html) => meta(html, 'og:image');

  it('is there on every page, and is the 1200 by 630 it declares', async () => {
    // A wrong-sized card letterboxes in Slack and Twitter, a missing one shows
    // nothing, and nothing else in the suite would notice either.
    const cards = new Map();
    for (const { file, html } of pages) {
      const card = cardOf(html);
      expect(card, file).toMatch(new RegExp(`^${ORIGIN}/assets/.+\\.jpg$`));
      expect(meta(html, 'twitter:image'), file).toBe(card);
      expect([meta(html, 'og:image:width'), meta(html, 'og:image:height')], file).toEqual(['1200', '630']);
      expect(meta(html, 'og:image:alt'), file).toMatch(/\S.*\.$/);
      cards.set(card, file);
    }
    for (const [card, file] of cards) {
      const path = join(DIST, card.slice(ORIGIN.length));
      expect(existsSync(path), `${file} -> ${card}`).toBe(true);
      const { format, width, height } = await sharp(path).metadata();
      expect({ format, width, height }, card).toEqual({ format: 'jpeg', width: 1200, height: 630 });
    }
  });

  it('is its own for a project and for a page outside the app, and the plate for the rest', () => {
    const own = new Map();
    for (const { file, html } of pages) {
      const card = cardOf(html).slice(ORIGIN.length);
      if (/^work\/(?!index)[\w-]+\.html$/.test(file)) own.set(file, card);
      else expect(card, file).toBe({ 'index.html': OG_OWN['/'], 'music.html': OG_OWN['/music'] }[file]?.[0] ?? OG_IMAGE);
    }
    expect(own.size).toBe(allProjects().length);
    for (const [file, card] of own) expect(card, file).toMatch(/^\/assets\/cards\/[\w-]+\.jpg$/);
    // No two share one, or a link to one project would show another.
    expect(new Set(own.values()).size).toBe(own.size);
  });
});

describe('the studio and the pinned figures', () => {
  it('are gone from every page', () => {
    const left = pages.filter(({ html }) => /href="\/(?:studio|figures)\b|kinetic studio|pinned figure|plate__(?:tape|pin|kento)/i.test(html));
    expect(left.map(({ file }) => file)).toEqual([]);
  });
});

describe('external links', () => {
  it('all open safely', () => {
    // No network: an attribute check, so it is instant and never flaky.
    const unsafe = [];
    for (const { file, html } of pages) {
      for (const m of html.matchAll(/<a\s[^>]*href="(https?:[^"]+)"[^>]*>/g)) {
        const tag = m[0];
        if (!/rel="[^"]*noopener/.test(tag) || !/rel="[^"]*noreferrer/.test(tag)) {
          unsafe.push(`${file} -> ${m[1]}`);
        }
      }
    }
    expect(unsafe).toEqual([]);
  });

  it('every URL in the content data is a well-formed http(s) URL', () => {
    const bad = [];
    const check = (v) => {
      if (typeof v !== 'string' || !/^https?:/.test(v)) return;
      try {
        const u = new URL(v);
        if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) bad.push(v);
      } catch { bad.push(v); }
    };
    const walkValue = (v) => {
      if (Array.isArray(v)) v.forEach(walkValue);
      else if (v && typeof v === 'object') Object.values(v).forEach(walkValue);
      else check(v);
    };
    walkValue(allProjects());
    expect(bad).toEqual([]);
  });
});

describe('the prerender manifest', () => {
  it('writes a file for every route it claims', () => {
    const missing = allRoutes().filter((r) => !resolves(r));
    expect(missing).toEqual([]);
  });

  it('gives each route its own title', () => {
    // Old addresses show the page that replaced them, so they share its title.
    const current = allRoutes().filter((r) => routeMeta(r).canonical === r);
    expect(new Set(current.map((r) => routeMeta(r).title)).size).toBe(current.length);
  });

  it('keeps every old address as a real page that defers to its replacement', () => {
    const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
    const old = [['/academic', '/research'], ['/figures', '/work'], ['/studio', '/work'], ...Object.keys(SUBJECT_BY_OLD_SLUG).map((slug) => [`/persona/${slug}`, '/work'])];
    expect(old).toHaveLength(7);
    for (const [from, to] of old) {
      expect(resolves(from), from).toBe(true);
      expect(routeMeta(from).canonical, from).toBe(to);
      expect(sitemap).not.toContain(`${from}<`);
    }
  });

  it('uses one name: no page shows the three old profile names', () => {
    for (const { file, html } of pages) {
      const words = html
        .replace(/<script[\s\S]*?<\/script>/g, '')
        .replace(/(?:href|src|content|srcset|data-[\w-]+)="[^"]*"/g, '');
      expect(words, file).not.toMatch(/\b(?:Yana|Ryoushi)\b/);
      // The GitHub account is still called Ryukijano, so repository names may be.
      expect(words, file).not.toMatch(/\bRyukijano\b(?!\/)/);
    }
  });

  it('lists every note in the sitemap, at its canonical URL', () => {
    const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
    const notes = allRoutes().filter((r) => r.startsWith('/notes/'));
    expect(notes.length).toBeGreaterThan(0);
    for (const route of notes) {
      expect(routeMeta(route).canonical).toBe(route);
      expect(sitemap).toContain(`<loc>https://ryukijano.github.io${route}</loc>`);
    }
  });

  it('opens the home page on a real project and links the story note', () => {
    const home = readFileSync(join(DIST, 'home.html'), 'utf8');
    const main = home.slice(home.indexOf('<main'));
    expect(main.match(/href="(\/work\/[^"]+)"/)[1]).toBe(`/work/${SELECTED[0].slug}`);
    expect(findProject(SELECTED[0].slug)).toBeTruthy();
    expect(main).toContain('href="/notes/beige-pc"');
  });

  it('renders 404.html from a not-found route, not from the home page', () => {
    const notFound = readFileSync(join(DIST, '404.html'), 'utf8');
    expect(notFound).toContain('noindex');
    expect(notFound).not.toContain('rel="canonical"');
    expect(notFound).toContain('This path isn’t on the site');
  });

  it('preloads the opening print on the home page only', () => {
    const withPrint = pages.filter((p) => /l\.rel = 'preload'/.test(p.html)).map((p) => p.file);
    expect(withPrint).toEqual(['home.html']);
  });

  it('preloads the display serif on every page that has words', () => {
    const without = pages.filter((p) => !/rel="preload"[^>]*as="font"/.test(p.html)).map((p) => p.file);
    expect(without).toEqual(['music.html']);
  });

  it('requests no third-party origin at all', () => {
    // The Google Fonts link cost two sequential round trips before text could
    // paint in its intended face.
    for (const { file, html } of pages) {
      expect(html, file).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
      expect(html, file).not.toMatch(/rel="preconnect"/);
    }
  });
});

describe('case-study figures', () => {
  const figures = () => allProjects().flatMap((project) => projectFigures(project).map((figure) => [project.title, figure]));

  it('gives every project at least one', () => {
    // It was 29 of 31 until each method figure became a drawing. A project
    // added without one should say so here, not as a page of bare text.
    expect(allProjects().filter((project) => !projectFigures(project).length).map(({ title }) => title)).toEqual([]);
  });

  it('every figure declares dimensions, alt text and its own scope', () => {
    // A figure without dimensions shifts the page; one without a scope note
    // oversells the work, which is the opposite of this site's whole stance.
    for (const [title, f] of figures()) {
      expect(f.kind, title).toMatch(/^(image|drawing)$/);
      expect(typeof f.width, title).toBe('number');
      expect(typeof f.height, title).toBe('number');
      expect(f.alt, title).toBeTruthy();
      expect(f.caption, title).toBeTruthy();
      expect(f.scope, title).toBeTruthy();
      if (/\.gif$/i.test(f.src)) expect(f.poster, title).toBeTruthy();
    }
  });

  it('a drawing names its program, and no file: the stills are printed from it', () => {
    const drawn = figures().filter(([, { kind }]) => kind === 'drawing');
    expect(drawn.length).toBeGreaterThan(20);
    for (const [title, f] of drawn) {
      expect(DRAWINGS, title).toHaveProperty([f.scene]);
      expect([f.width, f.height], title).toEqual([640, 400]);
      expect(f, title).not.toHaveProperty('src');
      expect(f, title).not.toHaveProperty('poster');
    }
    for (const [title, f] of figures()) if (f.kind === 'image') expect(f.src, title).toMatch(/^\/assets\/media\//);
  });

  it('no figure asset is heavy enough to undo the site\'s restraint', () => {
    // doom_ppo.gif was 7.8 MB. A multi-megabyte figure on a case study would
    // cost more than the figure adds. A drawing is text, so it counts zipped.
    const CAP = 700_000;
    const DRAWN_CAP = 20_000;
    for (const [title, f] of figures()) {
      for (const path of [f.src, f.poster].filter(Boolean)) {
        const file = join(DIST, path.slice(1));
        expect(existsSync(file), `${title}: ${path}`).toBe(true);
        expect(statSync(file).size, `${title}: ${path}`).toBeLessThan(CAP);
      }
      if (f.kind !== 'drawing') continue;
      for (const kind of ['light', 'dark']) {
        const path = `assets/drawings/${f.scene}-${kind}.svg`;
        expect(existsSync(join(DIST, path)), `${title}: ${path}`).toBe(true);
        expect(gzipSync(readFileSync(join(DIST, path))).length, `${title}: ${path}`).toBeLessThan(DRAWN_CAP);
      }
    }
  });
});

describe('the moving prints', () => {
  /** Two to eight seconds of a picture that moves all over. */
  const LOOP_CAP = 1_000_000;

  it('puts all thirty-eight supplied pictures somewhere on the site', () => {
    const seen = new Set();
    for (const { html } of pages) {
      for (const m of html.matchAll(/src="\/assets\/prints\/([a-z]+)(?:-still)?\.webp"/g)) seen.add(m[1]);
    }
    expect([...seen].sort()).toEqual([...Object.keys(PRINTS), 'cat'].sort());
    expect(seen.size).toBe(38);
  });

  it('opens a project on one only if there is such a project, and never the same one twice', () => {
    const hung = Object.entries(PROJECT_PRINTS);
    for (const [slug, id] of hung) {
      expect(findProject(slug), slug).toBeTruthy();
      expect(readFileSync(join(DIST, `work/${slug}.html`), 'utf8'), slug).toContain(`src="/assets/prints/${id}.webp"`);
    }
    expect(new Set(hung.map(([, id]) => id)).size).toBe(hung.length);
  });

  it('has a loop of each as video in both formats and as a small image, light enough to load on a page', () => {
    for (const id of Object.keys(PRINTS)) {
      for (const file of [`${id}.webm`, `${id}.mp4`, `${id}-small.webp`]) {
        const path = join(DIST, 'assets/prints', file);
        expect(existsSync(path), path).toBe(true);
        expect(statSync(path).size, path).toBeLessThan(LOOP_CAP);
      }
    }
  });

  it('has the Kanagawa wave as a film too, which starts on the picture itself', async () => {
    const film = (end) => join(DIST, `${PLATE.loop}${end}`);
    for (const end of ['.webm', '.mp4', '-small.webp']) expect(statSync(film(end)).size, end).toBeLessThan(1.5 * LOOP_CAP);
    const at = (file, page = 0) => sharp(file, { page }).resize(160, 88, { fit: 'fill' }).greyscale().raw().toBuffer();
    const apart = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;
    const first = await at(film('-small.webp'));
    const { pages: count } = await sharp(film('-small.webp'), { animated: true }).metadata();
    const whole = await at(join(DIST, PLATE.src));
    const middle = await at(film('-small.webp'), Math.round(count / 2));
    // As small and as hard pressed as it is, it is much nearer to the picture than to its own middle.
    expect(2 * apart(first, whole)).toBeLessThan(apart(middle, whole));
    // The sea has moved by then, all over.
    expect(first.filter((v, i) => Math.abs(v - middle[i]) > 16).length / first.length).toBeGreaterThan(0.2);
  });

  it('moves each enough to be seen, not a speck in a still picture', async () => {
    const faint = [];
    for (const id of Object.keys(PRINTS)) {
      const path = join(DIST, `assets/prints/${id}-small.webp`);
      const { pages: count } = await sharp(path, { animated: true }).metadata();
      const at = (page) => sharp(path, { page }).resize(160).greyscale().raw().toBuffer();
      const first = await at(0);
      let most = 0;
      for (const share of [0.25, 0.5, 0.75]) {
        const then = await at(Math.floor(share * count));
        most = Math.max(most, first.filter((v, i) => Math.abs(v - then[i]) > 16).length / first.length);
      }
      if (most < 0.05) faint.push(`${id}: ${(100 * most).toFixed(1)}%`);
    }
    expect(faint).toEqual([]);
  }, 60_000);

  it('declares each still at its real size, beside its motion mask', async () => {
    for (const [id, { w, h }] of Object.entries(PRINTS)) {
      const meta = await sharp(join(DIST, `assets/prints/${id}.webp`)).metadata();
      expect([meta.width, meta.height], id).toEqual([w, h]);
      expect(existsSync(join(DIST, `assets/prints/${id}-motion.png`)), id).toBe(true);
    }
  });
});

describe('what kind of work each project is', () => {
  it('is said on its own page and in the list', () => {
    // So that an exercise is never taken for a paper.
    const list = readFileSync(join(DIST, 'work.html'), 'utf8');
    for (const { slug, kind } of allProjects()) {
      expect(KINDS, slug).toHaveProperty([kind]);
      expect(readFileSync(join(DIST, 'work', `${slug}.html`), 'utf8'), slug).toContain(KINDS[kind]);
      expect(list).toContain(KINDS[kind]);
    }
  });

  it('gives every line of work its question and its longer account', () => {
    expect(Object.keys(QUESTIONS)).toEqual(DIRECTIONS.map(({ title }) => title));
    for (const { question, detail } of Object.values(QUESTIONS)) {
      expect(question.endsWith('?')).toBe(true);
      expect(detail.length).toBeGreaterThan(120);
    }
  });

  it('and the lines of work and the milestones point only at real ones', () => {
    const slugs = [...DIRECTIONS.flatMap(({ now, earlier }) => [...now, ...earlier]), ...MILESTONES.map(({ slug }) => slug)];
    expect(slugs.filter((slug) => !findProject(slug))).toEqual([]);
  });
});

describe('what a first-time visitor needs', () => {
  const page = (path) => readFileSync(join(DIST, path), 'utf8');

  it('has each selected project say whose work it was, and link to where it can be checked', () => {
    const home = page('home.html');
    for (const { slug } of SELECTED) {
      const { role, links } = findProject(slug);
      expect(home, slug).toContain(role);
      expect(home, slug).toContain(`href="${links[0].href}"`);
    }
  });

  it('says how to write to me under the name, and tells the story straight after the work', () => {
    const home = page('home.html');
    const at = ['id="now"', 'id="selected"', 'id="story"', 'id="play"', 'id="writing"'].map((id) => home.indexOf(id));
    expect(at).toEqual([...at].sort((a, b) => a - b));
    for (const way of ['mailto:', 'https://www.linkedin.com/']) {
      expect(home.indexOf(`href="${way}`), way).toBeGreaterThan(-1);
      expect(home.indexOf(`href="${way}`), way).toBeLessThan(at[0]);
    }
    expect(home.indexOf('href="/notes/beige-pc"')).toBeLessThan(at[0]);
  });

  it('puts the result, my part and the links of a project before its long text', () => {
    for (const { slug, found, role, links = [] } of allProjects()) {
      // A word with a hyphen in it is kept whole by a span, which is not part of what is said.
      const html = page(`work/${slug}.html`).replace(/<span class="whitespace-nowrap">(.*?)<\/span>/g, '$1');
      const text = html.indexOf('print__body-copy');
      if (existsSync(join(ROOT, 'src/content', `${slug}.md`))) expect(found, slug).toBeTruthy();
      for (const said of [found, role, ...links.map(({ href }) => `href="${href}"`)].filter(Boolean)) {
        const at = html.indexOf(said);
        expect(at, `${slug}: ${said}`).toBeGreaterThan(-1);
        expect(at, `${slug}: ${said}`).toBeLessThan(text);
      }
    }
  });
});

describe('the selected work on the home page', () => {
  it('shows a figure the case study has, and a recording moves unless the reader wants stillness', () => {
    const home = readFileSync(join(DIST, 'home.html'), 'utf8');
    for (const { slug, figure = 1 } of SELECTED) {
      const shown = projectFigures(findProject(slug) ?? {})[figure - 1];
      expect(shown, slug).toBeTruthy();
      if (shown.kind === 'drawing') continue;
      // Somebody's body is not to be shown to people scrolling past it.
      expect(shown.src, slug).not.toContain('esd-');
      expect(home, slug).toContain(`src="${shown.src}"`);
      if (shown.poster) expect(home, slug).toContain(`<source media="(prefers-reduced-motion: reduce)" srcSet="${shown.poster}"/>`);
    }
  });

  it('states only facts that the case study also states', () => {
    // Each number as its case study words it.
    const stated = {
      xraybot: ['9.4 billion', '9.4-billion-parameter'],
      'aims-surgical-phase-detection': ['89.5%', '89.5%'],
      'bradford-quantum-hackathon-2025': ['52.2%', '52.2%'],
      'causal-jepa-reproduction': ['49.3%', '49.3%'],
      'h-cgqe-conditional-gqe': ['0.15 mHa', '0.15 mHa'],
      warpphysics: ['1 mm', 'about a millimetre'],
      branchrt: ['2.3×', '2.3 times faster'],
    };
    expect(SELECTED.map(({ slug }) => slug)).toEqual(Object.keys(stated));
    for (const { slug, number } of SELECTED) {
      const [here, there] = stated[slug];
      expect(number, slug).toBe(here);
      const { note, desc } = findProject(slug);
      const written = ['src/content', 'src/content/short'].map((dir) => join(ROOT, dir, `${slug}.md`)).find(existsSync);
      const article = readFileSync(written, 'utf8');
      expect(`${article} ${note} ${desc}`, slug).toContain(there);
    }
  });
});
