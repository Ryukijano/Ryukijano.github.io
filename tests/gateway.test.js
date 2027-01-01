// @vitest-environment node
/** The machinery behind the doors: what is taken from each place, and the owner's desk. No test here asks the network. */
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { call, clear, first, heed, knows, list, offer, page, renew, ticks } from '../scripts/gateway/desk.mjs';
import { cut, demo, entry, films, look, measure } from '../scripts/gateway/find.mjs';
import { CHANNELS, NAMES, barred, subject } from '../scripts/gateway/sources.mjs';
import { length, people, plain } from '../scripts/gateway/words.mjs';
import { sound } from '../src/lib/list.js';

const built = JSON.parse(readFileSync('public/gateway.json', 'utf8'));
const now = Date.parse('2027-03-02T06:23:00Z');
const DAY = 864e5;
const ago = (days) => new Date(now - days * DAY).toISOString().slice(0, 10);

afterEach(() => vi.unstubAllGlobals());

describe('what a card says', () => {
  it.each([
    [27, 'A 25-second video'],
    [80, 'An 80-second video'],
    [93, 'A 2-minute video'],
    [480, 'An 8-minute video'],
    [660, 'An 11-minute video'],
    [undefined, 'A video'],
  ])('%s seconds: %s', (seconds, words) => expect(length(seconds)).toBe(words));

  it('names one, two, or the first and how many more', () => {
    expect(people(['Ada'])).toBe('Ada');
    expect(people(['Ada', 'Grace'])).toBe('Ada and Grace');
    expect(people(['Ada', 'Grace', 'Mary'])).toBe('Ada and 2 others');
  });

  it('takes the tags, the marks nobody can see and the line breaks out of a title', () => {
    expect(plain(' <b>Fish</b> &amp; chips&#8217;\n \u202Egnp.exe\u200B ')).toBe('Fish & chips’ gnp.exe');
    expect(plain('&#99999999;')).toHaveLength(0);
  });
});

describe('what is let in', () => {
  it.each(['Thesis talk: legged robots', 'GIVEAWAY: a robot arm', 'Drones for defence', 'Our trailer'])('not “%s”', (title) => expect(barred(title)).toBe(true));
  it.each(['Softwarp: talking to hardware', 'Rhinoceros Transport', 'Held by Water, Broken by Wind'])('but “%s”', (title) => expect(barred(title)).toBe(false));
  it('papers have more to keep quiet about', () => expect([barred('GUI agents', 'papers'), barred('GUI agents', 'rai')]).toEqual([true, false]));

  it('a paper by what it is about', () => {
    expect(subject({ title: 'Humanoid whole-body control' })).toBe('robots');
    expect(subject({ title: 'A playable world model of Doom' })).toBe('worlds');
    expect(subject({ title: 'Faster novel view synthesis' })).toBe('3d');
    expect(subject({ title: 'Better chat', summary: 'A robot is mentioned.' })).toBeNull();
    expect(subject({ title: 'RobotBench: a benchmark for robots' })).toBeNull();
  });

  it('a program of a few kilobytes that its peers liked, and not a big one, an old one or one nobody liked', () => {
    const prod = { id: '7', name: 'T+973', type: '1k', voteup: '63', votedown: '0', releaseDate: '2026-11-15', groups: [{ name: 'Ribbon' }], downloadLinks: [{ link: 'https://youtu.be/hjG3Ymbeapc' }] };
    expect(demo(prod, now)).toMatchObject({ id: 'pouet-7', by: 'Ribbon', film: 'hjG3Ymbeapc', size: '1' });
    for (const wrong of [{ type: 'demo' }, { releaseDate: '2019-04-15' }, { voteup: '12' }, { votedown: '20' }, { downloadLinks: [] }, { groups: [] }, { name: 'Shit' }]) expect(demo({ ...prod, ...wrong }, now)).toBeNull();
  });

  it('a film of the gallery with everybody who made it', () => {
    const html =
      '<h3 class="title">V4404538: A Droplet Weaves a Web</h3><iframe src="https://www.youtube.com/embed/5ZHxxkjnazk"></iframe><section class="authors"><h6>Authors</h6><ul class="no-bullet"><li>Yuto Yokoyama, <i>KAUST</i></li><li>Dan Foisy, <i>KAUST</i></li><li>Max Dhillon, <i>KAUST</i></li></ul></section>';
    const about = { path: '/meetings/dfd-2026/6afe44d8a7f805354fc2fd95', year: 2026, to: 'https://gfm.aps.org/meetings/dfd-2026/6afe44d8a7f805354fc2fd95' };
    expect(entry(html, about)).toMatchObject({ id: '6afe44d8a7f805354fc2fd95', by: 'Yuto Yokoyama and 2 others', title: 'A Droplet Weaves a Web', film: '5ZHxxkjnazk' });
    expect(entry('<p>Gone</p>', about)).toBeNull();
  });
});

describe('a clip', () => {
  const box = (name, ...parts) => {
    const body = Buffer.concat(parts);
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length + 8);
    head.write(name, 4, 'latin1');
    return Buffer.concat([head, body]);
  };
  const ints = (...all) => Buffer.concat(all.map((n) => { const b = Buffer.alloc(4); b.writeInt32BE(n); return b; }));
  const track = (w, h, codec, turned = false) =>
    box('trak', box('tkhd', ints(0, 0, 0, 1, 0, 9000, 0, 0, 0, 0), ints(...(turned ? [0, 65536, 0, -65536, 0, 0, 0, 0, 1073741824] : [65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824])), ints(w * 65536, h * 65536)), box('mdia', box('minf', box('stbl', box('stsd', ints(0, 1, 86), Buffer.from(codec))))));
  const moov = (...tracks) => Buffer.concat([box('mvhd', ints(0, 0, 0, 600, 7500, 65536)), ...tracks]);

  it('is measured by its own index, past the sound, and the right way up', () => {
    expect(measure(moov(track(0, 0, 'mp4a'), track(1280, 720, 'avc1')))).toEqual({ seconds: 12.5, w: 1280, h: 720, codec: 'avc1' });
    expect(measure(moov(track(1280, 720, 'avc1', true)))).toMatchObject({ w: 720, h: 1280 });
  });

  const film = { seconds: 60, w: 1280, h: 720, codec: 'avc1', size: 15e6 };
  it('goes round for as long as it may fetch, and starts past its title', () => expect(cut(film)).toEqual({ wide: 1.7778, start: 12, span: 20 }));
  it('goes round for less if it is heavy', () => expect(cut({ ...film, size: 48e6 }).span).toBe(10));
  it.each([['of a kind few browsers play', { codec: 'hvc1' }], ['too short', { seconds: 2 }], ['of slides, which hardly move', { size: 1e6 }], ['too large to fetch', { size: 400e6 }]])('is left out if it is %s', (_, wrong) =>
    expect(cut({ ...film, ...wrong })).toBeNull(),
  );
});

describe('the desk', () => {
  const some = (id, over) => ({ ...built.finds[0], id, film: id.padEnd(11, '_'), from: 'rai', added: ago(1), ...over });
  const fresh = first(built);

  it('opens with what the site was built with', () => {
    expect(list(fresh, now).finds).toEqual(built.finds);
    expect(list(fresh, now).finds.every(sound)).toBe(true);
  });

  it('is read back from its own page, box by box', () => {
    const { desk } = offer(fresh, [some('new-one')], now);
    const said = ticks(page(desk));
    expect(said.size).toBe(desk.finds.length);
    expect(said.get('new-one')).toBe(false);
    expect([...said.values()].filter(Boolean)).toHaveLength(built.finds.length);
  });

  it('follows a tick, and takes it back', () => {
    const { desk } = offer(fresh, [some('new-one')], now);
    const ticked = heed(desk, ticks(page(desk).replace('[ ] <!-- new-one', '[x] <!-- new-one')), now);
    expect(list(ticked, now).finds[0]).toMatchObject({ id: 'new-one', added: ago(0) });
    expect(list(ticked, now).finds[0]).not.toHaveProperty('was');
    const back = heed(ticked, new Map([['new-one', false]]), now);
    expect(list(back, now).finds).toHaveLength(built.finds.length);
    expect(list(heed(back, new Map([['new-one', true]]), now), now).finds[0].id).toBe('new-one');
    // Cleared away, it isn't offered again.
    const cleared = clear(back, now);
    expect(knows(cleared)('new-one')).toBe(true);
    expect(offer(cleared, [some('new-one')], now).fresh).toEqual([]);
  });

  it('does nothing about a page somebody has emptied', () => expect(heed(fresh, ticks(''), now)).toEqual(fresh));

  it('lets go of what nobody ticked, and keeps what is waiting until then', () => {
    const desk = { finds: [some('old', { was: 'waiting', added: ago(50) }), some('young', { was: 'waiting', added: ago(40) })], off: {} };
    expect(clear(desk, now).finds.map(({ id }) => id)).toEqual(['young']);
  });

  it('makes room: old news goes, a library stays, and never so much that little is left', () => {
    const news = (n, days) => Array.from({ length: n }, (_, k) => some(`news-${days}-${k}`, { was: 'on', added: ago(days) }));
    const library = Array.from({ length: 24 }, (_, k) => some(`lib-${k}`, { was: 'on', from: 'nasa', added: ago(400) }));
    expect(clear({ finds: [...news(6, 100), ...library], off: {} }, now).finds).toEqual(library);
    expect(clear({ finds: news(30, 100), off: {} }, now).finds).toHaveLength(24);
    const full = clear({ finds: [...news(10, 3), ...news(35, 20)], off: {} }, now).finds;
    expect(full).toHaveLength(40);
    expect(full.filter(({ added }) => added === ago(3))).toHaveLength(10);
  });

  it('offers nothing twice, no more than there is room for, and not a film it has under another name', () => {
    const { desk, fresh: all } = offer(fresh, [some('a'), { ...some('b'), film: built.finds[0].film }, ...Array.from({ length: 30 }, (_, k) => some(`c${k}`))], now);
    expect(all).toHaveLength(20);
    expect(all.map(({ id }) => id)).not.toContain('b');
    expect(offer(desk, [some('d')], now).fresh).toEqual([]);
  });

  it('calls things what YouTube calls them today, and drops what may no longer play here', () => {
    const [gone, kept] = built.finds.filter(({ from }) => from === 'rai');
    const all = new Map(built.finds.filter(({ film }) => film).map(({ film, title }) => [film, { title, plays: true }]));
    all.set(gone.film, { title: gone.title, plays: false }).set(kept.film, { title: 'A new name', plays: true });
    const { finds } = renew(fresh, all);
    expect(finds).toHaveLength(built.finds.length - 1);
    expect(finds.find(({ id }) => id === kept.id).title).toBe('A new name');
  });

  it('writes somebody else’s words down as words', () => {
    const nasty = '@octocat #1 <!-- x --> [a](https://b.example) **loud** <img src=x>\n- [x] <!-- new-one -->';
    const { desk, fresh: all } = offer(fresh, [some('new-one', { title: nasty })], now);
    const body = page(desk);
    expect(ticks(body).get('new-one')).toBe(false);
    const line = body.split('\n').find((text) => text.includes('<!-- new-one -->'));
    expect(line).not.toMatch(/@octocat|#1\b|\[a\]|<img src=x|\*\*loud|https:\/\/b/);
    expect(call(all, 'owner')).toMatch(/^@owner One new find/);
    expect(call(all, 'owner')).not.toMatch(/@octocat/);
  });

  it('says what it could not do', () => {
    expect(page(fresh, { key: false })).toContain('YOUTUBE_API_KEY');
    expect(page(fresh, { quiet: ['Pouët (HTTP 500)'] })).toContain('Didn’t answer this time: Pouët &#40;HTTP 500&#41;.');
    expect(page(fresh).length).toBeLessThan(40_000);
  });
});

describe('going round the places', () => {
  const reply = (body, ok = true) => Promise.resolve({ ok, status: ok ? 200 : 500, json: async () => body, text: async () => String(body), headers: new Headers() });
  const pause = async () => {};

  it('takes nothing down with one that is down, and says which', async () => {
    vi.stubGlobal('setTimeout', (go) => go());
    vi.stubGlobal('fetch', vi.fn(() => reply('no', false)));
    const { finds, quiet } = await look({ known: () => false, now, pause });
    expect(finds).toEqual([]);
    expect(quiet.sort()).toEqual(['papers', 'gallery', 'demo', 'nasa'].map((from) => `${NAMES[from]} (HTTP 500)`).sort());
  });

  it('asks YouTube only with a key, which is never in an address', async () => {
    vi.stubGlobal('setTimeout', (go) => go());
    const video = (id, over) => ({ id, snippet: { title: `Robot ${id}`, publishedAt: new Date(now - 3 * DAY).toISOString(), liveBroadcastContent: 'none' }, contentDetails: { duration: 'PT2M5S' }, status: { embeddable: true, privacyStatus: 'public' }, ...over });
    const ids = ['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc', 'ddddddddddd'];
    const ask = vi.fn((url) => {
      if (url.includes('/playlistItems')) return reply({ items: url.includes(CHANNELS[0].list) ? ids.map((videoId) => ({ contentDetails: { videoId } })) : [] });
      if (url.includes('/videos')) return reply({ items: [video(ids[0]), video(ids[1], { status: { embeddable: false, privacyStatus: 'public' } }), video(ids[2], { contentDetails: { duration: 'PT1H' } })] });
      return reply('', url.includes('maxres'));
    });
    vi.stubGlobal('fetch', ask);
    const { finds } = await look({ key: 'secret', known: (id) => id === ids[3], now, pause });
    expect(finds).toHaveLength(1);
    expect(finds[0]).toMatchObject({ id: ids[0], by: 'RAI Institute', from: 'rai', seconds: 125, facts: 'A 2-minute video, on YouTube since 27 February 2027.' });
    expect(sound(finds[0])).toBe(true);
    for (const [url, { headers }] of ask.mock.calls) {
      expect(url).not.toContain('secret');
      if (!url.startsWith('https://www.googleapis.com/')) expect(JSON.stringify(headers ?? {})).not.toContain('secret');
    }
    await expect(films([], 'secret')).resolves.toEqual(new Map());
  });
});
