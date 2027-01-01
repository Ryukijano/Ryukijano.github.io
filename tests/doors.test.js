// @vitest-environment node
/** Where the feed opens a door to somebody else's work, and how the list of it is kept. */
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FEED } from '../src/data/feed.js';
import { DOORS, finds as fetched, weave } from '../src/lib/doors.js';
import { lap } from '../src/lib/lap.js';
import { BUILT, sound } from '../src/lib/list.js';
import { met } from '../src/lib/met.js';

const { finds: list } = JSON.parse(readFileSync(`public${BUILT}`, 'utf8'));
const day = 20_820;
const laps = (n) => Array.from({ length: n }, (_, round) => lap(round).map((card, k, all) => ({ card, round, of: k + 1, all: all.length })));
const finds = (cards) => cards.filter(({ find }) => find).map(({ find }) => find);
const wordless = ({ print, title, end }) => Boolean(print && !title && !end);

describe('the list the site is built with', () => {
  it('can be shown, every one of it', () => expect(list.filter((find) => !sound(find))).toEqual([]));

  it('has each thing once', () => {
    expect(new Set(list.map(({ id }) => id)).size).toBe(list.length);
    const films = list.flatMap(({ film }) => film ?? []);
    expect(new Set(films).size).toBe(films.length);
  });

  it('comes from ten places or more, and no place has more than a quarter of it', () => {
    const by = Object.groupBy(list, ({ from }) => from);
    expect(Object.keys(by).length).toBeGreaterThanOrEqual(10);
    for (const [from, some] of Object.entries(by)) expect(some.length / list.length, from).toBeLessThanOrEqual(0.25);
  });
});

describe('what may be shown', () => {
  const film = list.find((find) => find.film);
  const clip = list.find((find) => find.clip);
  it.each([
    ['nothing', null],
    ['a name that is no text', { ...film, by: 7 }],
    ['a page that is no address', { ...film, to: 'javascript:alert(1)' }],
    ['a page not sent safely', { ...film, to: 'http://example.org/' }],
    ['an address with something hidden in it', { ...film, to: 'https://example.org/")' }],
    ['a film with a strange name', { ...film, film: '../../evil' }],
    ['a picture from somewhere else', { ...film, still: 'https://example.org/a.jpg' }],
    ['a clip from somewhere else', { ...clip, clip: 'https://cdn-uploads.huggingface.co.example.org/a.mp4' }],
    ['a shape no card has', { ...clip, wide: 40 }],
    ['a film from before its beginning', { ...film, start: -3 }],
    ['a film from no second', { ...film, start: '8&loop=1' }],
  ])('not %s', (_, find) => expect(sound(find)).toBe(false));
});

describe('the doors', () => {
  it('without a list, leave the feed as it is', () => expect(weave(laps(2), { list: [], day })).toEqual(laps(2).flat()));

  it('stand after cards that exist, seven or so apart, and the end of the first round is the owner’s', () => {
    const at = Object.keys(DOORS).map((id) => FEED.findIndex((card) => card.id === id));
    expect(at[0]).toBeGreaterThanOrEqual(8);
    at.slice(1).forEach((k, i) => expect(k - at[i], FEED[k].id).toBeGreaterThanOrEqual(6));
    expect(FEED.length - at.at(-1)).toBeGreaterThan(5);
  });

  it('never stand beside a picture without words, or beside a recording the first time round', () => {
    for (const seed of [day, day + 1, day + 9]) {
      const cards = weave(laps(3), { list, day: seed });
      cards.forEach(({ find, round }, k) => {
        if (!find) return;
        for (const { card } of [cards[k - 1], cards[k + 1]]) {
          expect(wordless(card), card.id).toBe(false);
          if (!round) expect(card.clip, card.id).toBeUndefined();
        }
      });
    }
  });

  it('leave the owner’s cards whole, in their order and with their count', () => {
    expect(weave(laps(3), { list, day }).filter(({ find }) => !find)).toEqual(laps(3).flat());
  });

  it('open eight times the first round, on something that moves by itself, and more often after that', () => {
    const cards = weave(laps(2), { list, day });
    const [first, second] = [0, 1].map((round) => finds(cards.filter((card) => card.round === round)));
    expect(first).toHaveLength(8);
    expect(first[0].clip).toBeTruthy();
    expect(second.length).toBeGreaterThan(8);
  });

  it('do not open on the same thing two days running', () => {
    const openers = Array.from({ length: 365 }, (_, k) => finds(weave(laps(1), { list, day: day + k }))[0]);
    expect(openers.filter((find, k) => find === openers[k - 1])).toEqual([]);
    expect(openers.every(({ clip }) => clip)).toBe(true);
    expect(finds(weave(laps(1), { list: list.filter(({ film }) => film), day }))).toHaveLength(8);
  });

  it('show nothing twice, and keep what is from one place apart', () => {
    const shown = finds(weave(laps(6), { list, day }));
    expect(new Set(shown).size).toBe(shown.length);
    shown.forEach(({ from }, k) => expect(shown.slice(Math.max(0, k - 5), k).map((find) => find.from)).not.toContain(from));
  });

  it('do not show what the owner’s cards beside them are about', () => {
    for (let seed = day; seed < day + 40; seed += 1) for (const { card, find, round } of weave(laps(1), { list, day: seed })) if (find && !round) expect(DOORS[card.id]).not.toContain(find.on);
  });

  it('are the same all day and others the next, and most of a week is new', () => {
    const on = (when) => finds(weave(laps(1), { list, day: when })).map(({ id }) => id);
    expect(on(day)).toEqual(on(day));
    expect(on(day)).not.toEqual(on(day + 1));
    expect(new Set(Array.from({ length: 7 }, (_, k) => on(day + k)).flat()).size).toBeGreaterThan(20);
  });

  it('stay shut where the reader has already been, and laying down another round moves none', () => {
    const cards = weave(laps(1), { list, day, from: 30 });
    expect(cards.slice(0, 31)).toEqual(laps(1)[0].slice(0, 31));
    expect(finds(cards)).toHaveLength(5);
    expect(weave(laps(2), { list, day, from: 30 }).slice(0, cards.length)).toEqual(cards);
  });
});


describe('the list as it is fetched', () => {
  const live = (answers) => {
    vi.stubGlobal('window', { location: { hostname: 'ryukijano.github.io' } });
    const ask = vi.fn(async (url) => answers[url.startsWith('https://raw.') ? 'branch' : 'built'] ?? { status: 404 });
    vi.stubGlobal('fetch', ask);
    return ask;
  };
  const says = (some) => ({ status: 200, json: async () => ({ finds: some }) });
  afterEach(() => {
    vi.unstubAllGlobals();
    met.clear();
  });

  it('is the one on the branch, an empty one too', async () => {
    const ask = live({ branch: says(list.slice(0, 2)), built: says(list) });
    expect(await fetched()).toEqual(list.slice(0, 2));
    expect(ask).toHaveBeenCalledTimes(1);
    live({ branch: says([]), built: says(list) });
    expect(await fetched()).toEqual([]);
  });

  it('is the built one only until there is a branch, and nothing at all while GitHub has trouble', async () => {
    live({ built: says(list) });
    expect(await fetched()).toEqual(list);
    live({ branch: { status: 429, json: async () => JSON.parse('429: Too Many Requests') }, built: says(list) });
    await expect(fetched()).rejects.toThrow();
  });

  it('leaves out what this visit has seen, and what can’t be shown', async () => {
    live({ branch: says([...list, { id: 'broken' }]) });
    met.add(list[0].id);
    expect(await fetched()).toEqual(list.slice(1));
  });
});
