// @vitest-environment node
/** The pages show the work. How the site and its pictures were made is for the repository. */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const DIST = new URL('../dist/', import.meta.url).pathname;
const walk = (dir) => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)]));
const pages = walk(DIST).filter((file) => file.endsWith('.html'));

const MAKING_OF =
  /worked out in the page|drawn by hand|I drew|redrawn from|cropped|relabelled|blacked out|traced for every pixel|grid of \d+ by \d+|small program|how one is written|running in your browser|are drawn\.|drawings? on this site|src\/kinetic|made this (?:site|website|page|picture)|this (?:site|website) (?:is|was) (?:made|built)/i;

/** Nor what the work was typed with. An agent that is the subject of a project is another matter. */
const TYPED_WITH = /coding[- ](?:agent|assistant)|(?:built|written|made|re-?ran|working) with (?:an? )?(?:AI|agents?|LLM)\b|AI[- ](?:assisted|generated|written)|\b(?:Copilot|Claude|Codex|Devin|ChatGPT|Claude Code|Cursor AI)\b/i;

const words = (file) =>
  readFileSync(file, 'utf8')
    .replace(/<meta[^>]*content="([^"]*)"[^>]*>/g, ' $1 ')
    .replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ');

describe('what the pages say', () => {
  it('is never which tools typed the code', () => {
    const files = [...pages, ...walk(join(DIST, 'content')).filter((file) => file.endsWith('.json'))];
    const said = files.flatMap((file) => {
      const text = words(file);
      const found = text.match(TYPED_WITH);
      return found ? [`${relative(DIST, file)}: ${text.slice(Math.max(0, found.index - 60), found.index + 80).replace(/\s+/g, ' ')}`] : [];
    });
    expect(said).toEqual([]);
  });

  it('is never how the site or a picture was made', () => {
    expect(pages.length).toBeGreaterThan(45);
    const said = pages.flatMap((file) => {
      const text = readFileSync(file, 'utf8')
        .replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ')
        .replace(/<[^>]+>/g, ' ');
      const found = text.match(MAKING_OF);
      return found ? [`${relative(DIST, file)}: ${text.slice(Math.max(0, found.index - 60), found.index + 80).replace(/\s+/g, ' ')}`] : [];
    });
    expect(said).toEqual([]);
  });
});
