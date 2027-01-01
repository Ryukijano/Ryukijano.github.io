/**
 * Emits one real HTML file per route, so a deep link is a 200 with its own
 * <title> and OG tags rather than a 404 whose body happens to be the app.
 *
 * Why this exists: GitHub Pages has no rewrites, so the site previously
 * shipped 404.html as a copy of index.html. That fixes the *body* but leaves
 * the *status* at 404, and crawlers and link unfurlers gate on status before
 * they parse — so no amount of client-side document.title could ever make a
 * shared case-study link present correctly.
 *
 * Flat files (dist/work/<slug>.html), not directories: Pages serves an
 * extensionless .html at 200 with no redirect, while a directory index 301s to
 * add a trailing slash — an extra round trip on every pasted link.
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { loadNotes, loadProjects } from './articles.mjs';
import { CARDS, cardSrc, printCards } from './print-cards.mjs';
import { THROUGH } from './through.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
const SSR = join(ROOT, 'dist-ssr', 'entry-server.js');

const { fetchEveryPage, render, allRoutes, routeMeta, LONG_FORM, HERO, printSrc, OWN_PAGES, ORIGIN, OG_IMAGE, OG_IMAGE_ALT, OG_OWN } =
  await import(SSR);
await fetchEveryPage();

const shell = readFileSync(join(DIST, 'index.html'), 'utf8');
const front = readFileSync(join(DIST, 'front.html'), 'utf8');
const music = readFileSync(join(DIST, 'music.html'), 'utf8');
const articles = loadProjects();
const notes = loadNotes();
// Keyed by the route's first segment: /work/<slug> and /notes/<slug>.
const texts = { work: articles, notes };

/** The long-form text a route carries: a case study's article, or a note. */
const articleFor = (path) => {
  const [, kind, slug] = path.split('/');
  const article = texts[kind]?.[slug];
  if (!article) return null;
  return { article, id: LONG_FORM[kind].id(slug), json: LONG_FORM[kind].json(slug) };
};

// JSON inside <script>: nothing may close the element early.
const scriptSafe = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The home page's print, preloaded for whichever stock the reader is on. The
 * stock is known only to the inline script in index.html, which runs first, so
 * this is a script too: a plain <link> would fetch the wrong print for half of
 * all visits.
 */
const PRELOAD =
  `<script>(() => {const l = document.createElement('link');l.rel = 'preload';l.as = 'image';` +
  `l.href = document.documentElement.dataset.theme === 'dark' ? '${printSrc(HERO.dark)}' : '${printSrc(HERO.light)}';` +
  `document.head.append(l);})();</script>`;

function headFor(meta, found) {
  const url = meta.canonical ? `${ORIGIN}${meta.canonical === '/' ? '/' : meta.canonical}` : ORIGIN;
  const card = CARDS[meta.canonical];
  const [image, alt] = card ? [cardSrc(card), card.alt] : (OG_OWN[meta.canonical] ?? [OG_IMAGE, OG_IMAGE_ALT]);
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}">`,
    meta.noindex ? '<meta name="robots" content="noindex">' : null,
    meta.canonical ? `<link rel="canonical" href="${url}">` : null,
    `<meta property="og:site_name" content="Gyanateet Dutta">`,
    `<meta property="og:title" content="${esc(meta.title)}">`,
    `<meta property="og:description" content="${esc(meta.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:image" content="${ORIGIN}${image}">`,
    `<meta property="og:image:alt" content="${esc(alt)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(meta.title)}">`,
    `<meta name="twitter:description" content="${esc(meta.description)}">`,
    `<meta name="twitter:image" content="${ORIGIN}${image}">`,
    `<meta name="twitter:image:alt" content="${esc(alt)}">`,
    // Where client-side navigation fetches this article from.
    found ? `<link rel="alternate" type="application/json" href="${found.json}">` : null,
  ].filter(Boolean);
  return tags.map((t) => `    ${t}`).join('\n');
}

/** A page with its placeholder head block replaced. */
function withHead(page, head) {
  const start = page.indexOf('<!--head-->');
  const end = page.indexOf('<!--/head-->');
  if (start === -1 || end === -1) {
    throw new Error('index.html, front.html or music.html is missing its <!--head--> ... <!--/head--> markers');
  }
  return `${page.slice(0, start)}${head}\n    ${THROUGH}${page.slice(end + '<!--/head-->'.length)}`;
}

/** What only the Xraybot page needs: the sheet of its robot, here before the first paint and not with the robot's script. */
const XRAY = readdirSync(join(DIST, 'assets')).find((file) => /^XRay-.*\.css$/.test(file));
const sheetFor = (path) => (path === '/work/xraybot' ? `\n    <link rel="stylesheet" href="/assets/${XRAY}">` : '');

/** Replace the shell's placeholder head block and inject the rendered body. */
function pageFor(path, { html, meta }, { withPreload }) {
  const found = articleFor(path);
  let out = withHead(shell, headFor(meta, found) + sheetFor(path));

  // The opening print is above the fold on the home page only.
  out = out.replace('<!--preload-->', withPreload ? PRELOAD : '');

  // The article the client hydrates against, so it never has to fetch the
  // page it already has.
  const data = found
    ? `<script type="application/json" id="${found.id}">${scriptSafe(found.article)}</script>\n`
    : '';
  return out.replace('<div id="root"></div>', `<div id="root">${html}</div>\n${data}`);
}

function write(relPath, contents) {
  const file = join(DIST, relPath);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

const routes = allRoutes();
// The front page and the music are not the app's: they are written as they are, in front.html and music.html.
write('index.html', withHead(front, headFor(routeMeta('/'))));
rmSync(join(DIST, 'front.html'));
write('music.html', withHead(music, headFor(routeMeta('/music'))));
for (const path of routes.filter((route) => !OWN_PAGES.includes(route))) {
  const rendered = render(path, { articles, notes });
  write(`${path.slice(1)}.html`, pageFor(path, rendered, { withPreload: path === '/home' }));
}

// Each article and note as JSON, for client-side navigation to fetch.
for (const [kind, compiled] of Object.entries(texts)) {
  for (const [slug, article] of Object.entries(compiled)) {
    write(LONG_FORM[kind].json(slug).slice(1), JSON.stringify(article));
  }
}

// /work needs to resolve whether or not Pages prefers the file to the
// directory that the case studies create alongside it.
write('work/index.html', readFileSync(join(DIST, 'work.html')));

// 404.html is rendered from an unknown route, not copied from the home page,
// so a genuinely missing URL no longer claims to be the home page. Pages also
// serves it for a page typed with a slash on the end, so it looks there first.
const WITHOUT_SLASH =
  `<script>(() => {const {pathname: p, search, hash} = location;` +
  // With the origin in front, since a path may itself begin with two slashes and be read as another site.
  `if (/[^/]\\/+$/.test(p)) location.replace(location.origin + p.replace(/\\/+$/, '') + search + hash);})();</script>`;
write(
  '404.html',
  pageFor('/__not-found__', render('/__not-found__', { articles, notes }), { withPreload: false }).replace('</title>', `</title>\n    ${WITHOUT_SLASH}`),
);

// Sitemap lists canonical URLs only, so old addresses do not compete with the
// pages that replaced them.
const canonical = [...new Set(routes.map((p) => routeMeta(p).canonical).filter(Boolean))];
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    canonical.map((p) => `  <url><loc>${ORIGIN}${p}</loc></url>`).join('\n') +
    `\n</urlset>\n`,
);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);

if (existsSync(join(ROOT, 'dist-ssr'))) rmSync(join(ROOT, 'dist-ssr'), { recursive: true });

const cards = await printCards(DIST);

console.log(
  `prerendered ${routes.length} routes + 404.html, sitemap.xml (${canonical.length} URLs), robots.txt, ${cards} link cards`,
);
