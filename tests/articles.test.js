import { OPTIC_FOR } from '../src/data/optics.js';
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { compileArticle, CONTENT, NOTES_DIR } from '../scripts/articles.mjs';
import { ARTICLES, NOTE_ARTICLES } from '../src/content/index.js';
import { NOTES } from '../src/data/notes.js';
import { allProjects, projectFigures } from '../src/data/portfolio.js';

const DIST = resolve(import.meta.dirname, '..', 'dist');
const files = readdirSync(CONTENT).filter((f) => f.endsWith('.md'));
const shortFiles = readdirSync(join(CONTENT, 'short')).filter((f) => f.endsWith('.md'));
const noteFiles = readdirSync(NOTES_DIR).filter((f) => f.endsWith('.md'));
const bySlug = Object.fromEntries(allProjects().map((p) => [p.slug, p]));

describe('long-form case studies', () => {
  it('the client list names exactly the articles on disk', () => {
    // The client fetches only what ARTICLES lists; a file missing from it
    // would never be shown after a client-side navigation.
    expect([...ARTICLES].sort()).toEqual(files.map((f) => f.slice(0, -3)).sort());
  });

  it.each(files)('%s belongs to a project and places only its real figures', (file) => {
    const slug = file.slice(0, -3);
    const project = bySlug[slug];
    expect(project, slug).toBeTruthy();
    const article = compileArticle(readFileSync(join(CONTENT, file), 'utf8'));
    const plates = projectFigures(project);
    for (const n of article.figures.filter(Boolean)) {
      expect(n, `${slug}: figure ${n}`).toBeGreaterThanOrEqual(1);
      expect(n, `${slug}: figure ${n}`).toBeLessThanOrEqual(plates.length);
    }
    expect(new Set(article.figures).size, `${slug}: a figure placed twice`).toBe(article.figures.length);
    // Figure 0 is an optic, or the robot on Xraybot's page. It is placed where there is one, and only there.
    expect(article.figures.includes(0), `${slug}: optic`).toBe(slug in OPTIC_FOR || slug === 'xraybot');
  });

  it('every project has its words: a write-up, or a short text of its own, and never both', () => {
    expect([...files, ...shortFiles].map((f) => f.slice(0, -3)).sort()).toEqual(Object.keys(bySlug).sort());
  });

  it.each(shortFiles)('%s is on its page without a script, and is sent to a reader who navigates', (file) => {
    const slug = file.slice(0, -3);
    const article = compileArticle(readFileSync(join(CONTENT, 'short', file), 'utf8'));
    expect(article.words).toBeGreaterThan(30);
    expect(readFileSync(join(DIST, 'work', `${slug}.html`), 'utf8')).toContain(article.chunks[0]);
    expect(JSON.parse(readFileSync(join(DIST, 'content', `${slug}.json`), 'utf8')).chunks).toEqual(article.chunks);
  });

  it.each(files)('%s is a write-up, not a blurb', (file) => {
    const article = compileArticle(readFileSync(join(CONTENT, file), 'utf8'));
    const html = article.chunks.join('');
    expect(article.words).toBeGreaterThan(600);
    expect((html.match(/<h2>/g) || []).length).toBeGreaterThanOrEqual(3);
    // No drafting leftovers.
    expect(html).not.toMatch(/TODO|TK|lorem/i);
  });

  it('sets quotes, units and raised figures, and leaves code alone', () => {
    const [html] = compileArticle("It's \"fine\" at 4 MB and 2⁻¹², says `don't \"4 MB\"`. H₂'s (p = 0.4).").chunks;
    expect(compileArticle('44 mm, then 1.07 × 10⁻⁶ hartree').chunks[0]).toContain('44\u00a0mm, then 1.07\u00a0×\u00a010<sup>−6</sup>\u00a0hartree');
    expect(html).toContain('It’s “fine” at 4\u00a0MB and 2<sup>−12</sup>');
    expect(html).toContain('don&#39;t &quot;4 MB&quot;');
    expect(html).toContain('H<sub>2</sub>’s (p\u00a0=\u00a00.4)');
  });

  it.each(ARTICLES)('%s is prerendered into its page, with a JSON copy for navigation', (slug) => {
    const page = readFileSync(join(DIST, 'work', `${slug}.html`), 'utf8');
    expect(page).toContain(`id="article-${slug}"`);
    expect(page).toContain(`href="/content/${slug}.json"`);
    expect(page).toMatch(/class="print__body-copy article"[\s\S]*?<h2>/);
    expect(existsSync(join(DIST, 'content', `${slug}.json`))).toBe(true);
  });
});

describe('notes', () => {
  it('the client list names exactly the notes on disk', () => {
    expect([...NOTE_ARTICLES].sort()).toEqual(noteFiles.map((f) => f.slice(0, -3)).sort());
  });

  it('every note on disk has its title and date, and nothing else does', () => {
    // A note without data has no route; data without a note is a page with
    // no text.
    expect(NOTES.map((n) => n.slug).sort()).toEqual([...NOTE_ARTICLES].sort());
    for (const note of NOTES) {
      for (const field of ['title', 'standfirst', 'date']) {
        expect(note[field], `${note.slug}: ${field}`).toBeTruthy();
      }
    }
  });

  it('no note slug is also a project slug', () => {
    // Both are compiled into dist/content/, one folder apart; keep the two
    // name spaces from ever being confused.
    expect(NOTES.filter((n) => bySlug[n.slug]).map((n) => n.slug)).toEqual([]);
  });

  it.each(noteFiles)('%s places no figures and carries no drafting leftovers', (file) => {
    const note = compileArticle(readFileSync(join(NOTES_DIR, file), 'utf8'));
    expect(note.figures).toEqual([]);
    expect(note.chunks.join('')).not.toMatch(/TODO|TK|lorem/i);
  });

  it.each(NOTE_ARTICLES)('%s is prerendered into its page, with a JSON copy for navigation', (slug) => {
    const page = readFileSync(join(DIST, 'notes', `${slug}.html`), 'utf8');
    expect(page).toContain(`id="note-${slug}"`);
    expect(page).toContain(`href="/content/notes/${slug}.json"`);
    expect(page).toMatch(/class="note__body article"[\s\S]*?<p>/);
    expect(existsSync(join(DIST, 'content', 'notes', `${slug}.json`))).toBe(true);
  });
});
