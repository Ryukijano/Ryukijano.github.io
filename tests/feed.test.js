// @vitest-environment node
/** What the feed deals out: everything on a card exists, and a new round is the same cards in another order. */
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HOME_BIO } from '../src/data/bio.js';
import { drawing } from '../src/data/drawings.js';
import { FEED } from '../src/data/feed.js';
import { OPTICS } from '../src/data/optics.js';
import { OTHERS } from '../src/data/others.js';
import { findProject, projectFigures } from '../src/data/portfolio.js';
import { PRINTS } from '../src/data/prints.js';
import { ENDS, RESTS } from '../src/data/rests.js';
import { lap } from '../src/lib/lap.js';
import { resolveRoute } from '../src/lib/navigation.js';

const ids = (cards) => cards.map(({ id }) => id);

describe('the cards', () => {
  it('have an id each', () => expect(new Set(ids(FEED)).size).toBe(FEED.length));

  it('show one thing each, and it is there', () => {
    for (const card of FEED) {
      expect(['print', 'drawing', 'clip', 'optic', 'show'].filter((key) => key in card), card.id).toHaveLength(1);
      if (card.print) expect(PRINTS, card.id).toHaveProperty(card.print);
      if (card.optic) expect(OPTICS, card.id).toHaveProperty(card.optic);
      if (card.drawing) expect(drawing(card.drawing)?.scope, card.id).toBeTruthy();
      if (card.clip === undefined) continue;
      const { src, poster, alt, scope, width, height } = card.clip.src ? card.clip : projectFigures(findProject(card.id))[card.clip];
      expect(alt && scope && width && height, card.id).toBeTruthy();
      for (const file of [src, poster]) expect(existsSync(`public${file}`), file).toBe(true);
    }
  });

  it('have a place each, the ones in others.js too', () => expect(ids(FEED)).toEqual(expect.arrayContaining(ids(OTHERS))));

  it('lead somewhere that exists', () => {
    for (const { id, to } of FEED) {
      if (!to || to.startsWith('https://')) continue;
      expect(resolveRoute(to.split('#')[0]).kind, id).not.toBe('unknown');
      if (to.startsWith('/work/')) expect(findProject(to.slice(6)), id).toBeTruthy();
    }
  });

  it('say what a picture without words is, to a reader who can’t see it', () => {
    const wordless = FEED.filter(({ title, end }) => !title && !end);
    expect(ids(wordless).sort()).toEqual(Object.keys(RESTS).sort());
    for (const alt of Object.values(RESTS)) expect(alt).toMatch(/^\S.{20,}\.$/);
  });

  it('never show one picture twice', () => {
    const prints = FEED.map(({ print }) => print).filter(Boolean);
    expect(new Set(prints).size).toBe(prints.length);
  });

  it('open on the same words as the home page, and say which way to go', () => expect(FEED[0].line).toBe(`${HOME_BIO.statement} Scroll down to see them.`));

  it('leave three or more with words between any two without', () => {
    const at = FEED.flatMap(({ title, end }, k) => (title || end ? [] : [k]));
    at.slice(1).forEach((k, i) => expect(k - at[i], FEED[k].id).toBeGreaterThan(2));
  });
});

describe('going round again', () => {
  const home = FEED.length - 1;

  it('deals the same cards, without the one that opens it, and ends on the same one', () => {
    for (const n of [1, 2, 7, 400]) {
      expect(ids(lap(n)).sort()).toEqual(ids(FEED.slice(1)).sort());
      expect(lap(n)[home - 1].end).toBe(true);
    }
  });

  it('in another order each time, and the same one on every visit', () => {
    expect(ids(lap(1))).not.toEqual(ids(FEED.slice(1)));
    expect(ids(lap(2))).not.toEqual(ids(lap(1)));
    expect(ids(lap(2))).toEqual(ids(lap(2)));
  });

  it('has something to say at the end of it', () => expect(ENDS.every(({ title, line }) => title && line)).toBe(true));
});
