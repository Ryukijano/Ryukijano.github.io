/**
 * Long-form case studies: Markdown in src/content/<slug>.md, compiled here at
 * build time. Never imported by the client bundle.
 *
 * Why not a JS module: the writing is the heaviest content on the site, and
 * shipping it inside the bundle would spend the JS budget on prose. Instead
 * the prerender puts each article into its own page, and writes
 * dist/content/<slug>.json for client-side navigation to fetch.
 *
 * A line `<!-- figure 2 -->` places the project's second figure at that point
 * in the text; figures not placed follow the article, as before. A line
 * `<!-- optic -->` places its optic, if it has one, and is counted as figure 0.
 *
 * A project with less to say has a paragraph or two in src/content/short/, and
 * goes the same way, marked `short`.
 *
 * Notes (/notes/<slug>) are compiled the same way from src/content/notes/.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Marked } from 'marked';

const ROOT = resolve(import.meta.dirname, '..');
export const CONTENT = join(ROOT, 'src', 'content');
export const SHORT_DIR = join(CONTENT, 'short');
export const NOTES_DIR = join(CONTENT, 'notes');

const WORDS_PER_MINUTE = 230;
const MARKER = /^<!--\s*(?:figure\s+(\d+)|optic)\s*-->$/;

// Typing is plain and printing is not: straight quotes are turned here, and a
// number is tied to its unit so the two never part at the end of a line. Code
// is left alone, because only text tokens pass through.
const UNITS = 'mHa|hartree|TFLOP/s|[GM]B/s|[GM]B|dB|ms|W|nm|mm|Å|qubits|shots|bp|min';
const setType = (text) =>
  text
    .replace(/(^|[\s([—–])"(?=\S)/g, '$1“')
    .replace(/"/g, '”')
    .replace(/(^|[\s([—–“])'(?=[^\s.,;:)]{2})(?!s\b)/g, '$1‘')
    .replace(/'/g, '’')
    .replace(new RegExp(`([\\d⁰¹²³⁴⁵⁶⁷⁸⁹]) (?=(${UNITS})(?![\\w/]))`, 'g'), '$1\u00a0')
    .replace(/(\d) × (?=\d)/g, '$1\u00a0×\u00a0')
    .replace(/\bp = (?=0)/g, 'p\u00a0=\u00a0');

const marked = new Marked({
  gfm: true,
  walkTokens(token) {
    if (token.type === 'text' && !token.tokens) token.text = setType(token.text);
  },
});

// The site's fonts carry ordinary figures only, so raised and lowered ones are
// marked up instead of being borrowed from whatever font the reader has.
const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿ';
const LOWERED = '₀₁₂₃₄₅₆₇₈₉';
const scripts = (html) =>
  html
    .replace(new RegExp(`[${RAISED}]+`, 'g'), (run) => `<sup>${[...run].map((c) => '0123456789−n'[RAISED.indexOf(c)]).join('')}</sup>`)
    .replace(new RegExp(`[${LOWERED}]+`, 'g'), (run) => `<sub>${[...run].map((c) => LOWERED.indexOf(c)).join('')}</sub>`);

// A name that must not be cut at its hyphen when a line ends.
const wholeNames = (html) => html.replace(/\bH-cGQE\b/g, '<span class="whitespace-nowrap">H-cGQE</span>');

// Tables get a scrolling wrapper, so a wide one never pushes the page
// sideways on a phone.
const wrapTables = (html) =>
  html.replace(/<table>/g, '<div class="article__table"><table>').replace(/<\/table>/g, '</table></div>');

// An external link leaves the way every other one on the site does: in a new
// tab, with no opener and no referrer.
const externalLinks = (html) =>
  html.replace(/<a href="(https?:[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener noreferrer"');

export function compileArticle(markdown) {
  const chunks = [];
  const figures = [];
  let buffer = [];
  for (const line of markdown.split('\n')) {
    const m = line.trim().match(MARKER);
    if (m) {
      chunks.push(buffer.join('\n'));
      figures.push(Number(m[1] ?? 0));
      buffer = [];
    } else {
      buffer.push(line);
    }
  }
  chunks.push(buffer.join('\n'));

  const words = markdown
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/[#>*_`|[\]()-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;

  return {
    chunks: chunks.map((c) => wholeNames(scripts(externalLinks(wrapTables(marked.parse(c.trim())))))),
    // figures[i] follows chunks[i]
    figures,
    words,
    minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
  };
}

export function loadArticles(dir = CONTENT) {
  if (!existsSync(dir)) return {};
  const out = {};
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.md')) continue;
    const slug = file.slice(0, -3);
    out[slug] = compileArticle(readFileSync(join(dir, file), 'utf8'));
  }
  return out;
}

/** What every project's page says: a write-up, or a short account of it. */
export const loadProjects = () => ({
  ...Object.fromEntries(Object.entries(loadArticles(SHORT_DIR)).map(([slug, text]) => [slug, { ...text, short: true }])),
  ...loadArticles(),
});

export const loadNotes = () => loadArticles(NOTES_DIR);
