// @vitest-environment node
/** The machinery behind the doors: what is taken from each place, and the owner's desk. No test here asks the network. */
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { call, clear, first, heed, knows, list, offer, page, recut, renew, ticks } from '../scripts/gateway/desk.mjs';
import { around, cut, demo, entry, films, look, measure, parts, preprints } from '../scripts/gateway/find.mjs';
import { CHANNELS, NAMES, barred, subject } from '../scripts/gateway/sources.mjs';
import { FACTS, credit, length, named, people, plain } from '../scripts/gateway/words.mjs';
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

  it('leaves the tags off the end of a title, and one that is part of the sentence on', () => {
    expect(named('Distorting space with sine functions #maths #math #mathematics')).toBe('Distorting space with sine functions');
    expect(named('I drew a city with #mathematics')).toBe('I drew a city with #mathematics');
  });

  it.each([
    ['Credit: NASA&#8217;s Goddard Space Flight CenterMusic: &#8220;Shadowless&#8221; from Universal Production MusicWatch this video on the <a href="x">channel</a>.</div>', 'NASA’s Goddard Space Flight Center'],
    ['Credit: NASA&#8217;s Goddard Space Flight Center Watch this video on the <a href="x">channel</a></div>', 'NASA’s Goddard Space Flight Center'],
    ['Credit: NASA/AEI/ZIB/M. Koppitz and L. Rezzolla (opens in a new tab)"><img src="a.jpg"></div>', 'NASA/AEI/ZIB/M. Koppitz and L. Rezzolla'],
    ['Credits: NCSA, NASA, A. Kritsuk, M. Norman</div>Credit: Somebody else</div>', 'NCSA, NASA, A. Kritsuk, M. Norman'],
    ['Credit: NASA&#8217;s Goddard Space Flight CenterPlease note: The closing time-lapse in this video is Copyright</div>', null],
    [`Credit: ${'and '.repeat(60)}</div>`, null],
    ['Nobody is named.</div>', null],
  ])('reads whom NASA names, and no further: %s', (page, who) => expect(credit(page)).toBe(who));

  it('calls a video a simulation only where its makers do', () => {
    const facts = (title) => FACTS.nasa({ date: '2026-03-04', credit: 'NASA', title });
    expect(facts('Simulations of Weak Black Hole Jets')).toMatch(/^A simulation, on NASA’s site since 4 March 2026/);
    expect(facts('Black Hole Accretion Disk Visualization')).toMatch(/^A visualisation,/);
    expect(facts('The Planet around Beta Pictoris')).toMatch(/^A video,/);
  });

  it('takes the day and the names of a paper from arXiv', () => {
    const feed = '<feed><id>x</id><entry><id>http://arxiv.org/abs/2612.37438v2</id><published>2026-12-22T17:59:01Z</published><author><name>Fan Yang</name></author><author><name>Ada &amp; Co</name></author></entry><entry><id>http://arxiv.org/api/errors</id></entry></feed>';
    expect([...preprints(feed)]).toEqual([['2612.37438', { date: '2026-12-22', names: ['Fan Yang', 'Ada & Co'] }]]);
    expect(FACTS.paper({})).toBe('A preprint on arXiv. The video is from its page on Hugging Face.');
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
  /** One picture a second, each of so many bytes. */
  const index = (...sizes) => box('trak', box('tkhd', ints(0, 0, 0, 1, 0, 9000, 0, 0, 0, 0, 65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824, 1280 * 65536, 720 * 65536)), box('mdia', box('mdhd', ints(0, 0, 0, 100, 0)), box('minf', box('stbl', box('stsd', ints(0, 1, 86), Buffer.from('avc1')), box('stts', ints(0, 1, sizes.length, 100)), box('stsz', ints(0, 0, sizes.length, ...sizes))))));
  const moov = (...tracks) => Buffer.concat([box('mvhd', ints(0, 0, 0, 600, 7500, 65536)), ...tracks]);

  it('is measured by its own index, past the sound, and the right way up', () => {
    expect(measure(moov(track(0, 0, 'mp4a'), track(1280, 720, 'avc1')))).toEqual({ seconds: 12.5, w: 1280, h: 720, codec: 'avc1', load: [] });
    expect(measure(moov(track(1280, 720, 'avc1', true)))).toMatchObject({ w: 720, h: 1280 });
    expect(measure(moov(track(0, 0, 'mp4a'), index(900, 20, 700)))).toMatchObject({ w: 1280, h: 720, load: [900, 20, 700] });
  });

  it('whose index counts wrong is read no further than the index goes', () => {
    const wrong = index(900, 20);
    wrong.writeUInt32BE(4e9, wrong.indexOf('stsz') + 12);
    wrong.writeUInt32BE(4e9, wrong.indexOf('stts') + 8);
    expect(measure(moov(wrong)).load).toEqual([900, 20]);
  });

  const film = { seconds: 60, w: 1280, h: 720, codec: 'avc1', size: 15e6 };
  it('goes round for twenty seconds, and starts past its title', () => expect(cut({ ...film, size: 12e6 })).toEqual({ wide: 1.7778, start: 12, span: 20 }));
  it.each([15e6, 24e6, 48e6, 90e6])('of %d bytes starts so late that no more than ten million are left to fetch', (size) => {
    const { start, span } = cut({ ...film, size });
    expect(size * (1 - start / film.seconds)).toBeLessThanOrEqual(10e6);
    expect(start + span).toBeLessThanOrEqual(film.seconds);
  });
  const seconds = (...parts) => parts.flatMap(([count, bytes]) => Array(count).fill(bytes));
  const made = (...parts) => {
    const load = seconds(...parts);
    return { ...film, seconds: load.length, load, size: load.reduce((sum, bytes) => sum + bytes, 0) };
  };
  it('goes round where the most happens, and not over the writing at either end', () => {
    expect(cut(made([6, 5e3], [20, 2e5], [3, 5e3], [14, 4e5], [17, 5e3]))).toMatchObject({ start: 29, span: 14 });
    expect(cut(made([10, 5e3], [40, 2e5], [10, 5e3]))).toMatchObject({ start: 12, span: 20 });
  });
  it('takes what moves only from where there is little enough left to fetch', () => {
    const big = made([30, 1e6], [5, 5e3], [6, 1e6], [19, 5e3]);
    expect(cut(big)).toMatchObject({ start: 35, span: 6 });
    expect(cut(made([40, 1e6], [20, 5e3]))).toMatchObject({ start: 31, span: 9 });
    expect(cut(made([30, 1e6], [15, 5e3], [3, 4e6], [12, 5e3]))).toBeNull();
  });
  it('goes round where there is the most left of it, when it ends within a second', () =>
    expect(cut({ ...made([10, 5e3], [4, 9e5], [23, 5e3], [3, 1e6], [1, 2e5]), seconds: 40.2 })).toMatchObject({ start: 10, span: 4 }));
  it.each([
    ['14576_BHPlunge_360_FINAL_1080.mp4', 2160, 1080, true],
    ['14576_BHPlunge_Explainer_1080.mp4', 1920, 1080, false],
    ['BH_Accretion_Disk_Sim_360_1080.mp4', 1080, 1080, false],
    ['14576_BH_Plunge_Rectilinear_2160x1080_30.mp4', 2160, 1080, false],
  ])('%s is for looking round in: %s by %s, %s', (name, w, h, yes) => expect(around(`https://assets.science.nasa.gov/360/${name}`, { w, h })).toBe(yes));
  it('that is short goes round whole', () => expect(cut(made([2, 5e3], [6, 3e5], [2, 5e3]))).toMatchObject({ start: 0, span: 10 }));
  it('takes the one thing that happens in a film where little does', () => expect(cut(made([30, 5e3], [5, 15e5], [25, 5e3]))).toMatchObject({ start: 30, span: 5 }));
  it('counts the sound under a quiet end as left to fetch', () => {
    const film = made([12, 5e3], [20, 5e5], [28, 5e3]);
    expect(cut({ ...film, size: film.size + 60 * 1e5 })).toMatchObject({ start: 21, span: 11 });
  });

  const held = (...sizes) => Buffer.concat([box('ftyp', ints(0)), box('moov', box('mvhd', ints(0, 0, 0, 600, 600 * sizes.length, 65536)), index(...sizes))]);
  it('is asked for again by its index alone', async () => {
    const whole = { good: held(...seconds([6, 5e3], [20, 2e5], [3, 5e3], [14, 4e5], [17, 5e3])), slides: held(...seconds([60, 9e3])) };
    const ask = vi.fn(async (url, { headers }) => {
      const film = whole[url];
      const [from, to] = headers.range.match(/\d+/g).map(Number);
      return { ok: true, status: 206, headers: new Headers({ 'content-range': `bytes ${from}-${to}/${url === 'good' ? 9730000 : 540000}` }), arrayBuffer: async () => Uint8Array.from(film.subarray(from, to + 1)).buffer };
    });
    vi.stubGlobal('fetch', ask);
    expect(await parts([{ id: 'a', clip: 'good' }, { id: 'b', clip: 'slides' }, { id: 'c', film: 'x' }])).toEqual(new Map([['a', { wide: 1.7778, start: 29, span: 14 }], ['b', null]]));
    expect(ask).toHaveBeenCalledTimes(6);
  });
  it('doesn’t wait for the others when a place is down', async () => {
    vi.stubGlobal('setTimeout', (go) => go());
    const finds = Array.from({ length: 20 }, (_, id) => ({ id, clip: `https://a/${id}.mp4` }));
    // Nobody is answered before all have asked.
    let open;
    const asked = new Promise((done) => (open = done));
    let count = 0;
    vi.stubGlobal('fetch', async () => {
      if (++count === finds.length) open();
      await asked;
      throw new Error('gone');
    });
    expect(await parts(finds)).toEqual(new Map());
  });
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

  it('cuts again what still waits, drops what has no good part any more, and leaves what was ticked in the meantime as it was seen', () => {
    const old = { film: undefined, start: 40, span: 20 };
    const { desk } = offer({ finds: [], off: {} }, ['a', 'b', 'c', 'd'].map((id) => some(id, old)), now);
    const ticked = heed(desk, new Map([['d', true]]), now);
    const part = { wide: 1.5, start: 9, span: 6 };
    const { finds } = recut(ticked, new Map([['a', part], ['b', null], ['d', part]]));
    expect(finds.map(({ id, start, span }) => [id, start, span])).toEqual([['a', 9, 6], ['c', 40, 20], ['d', 40, 20]]);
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

  it('of things from the same day, lets one go from the place that has the most', () => {
    const from = (place, n) => Array.from({ length: n }, (_, k) => some(`${place}-${k}`, { was: 'on', from: place, added: ago(5) }));
    const { finds } = clear({ finds: [...from('papers', 9), ...from('lague', 20), ...from('nasa', 15)], off: {} }, now);
    expect(Object.values(Object.groupBy(finds, (find) => find.from)).map((all) => all.length)).toEqual([9, 16, 15]);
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
    all.set(kept.film, { title: 'GIVEAWAY: double your coins', plays: true });
    expect(renew(fresh, all).finds.map(({ id }) => id)).not.toContain(kept.id);
  });

  it('shows the owner the seconds of a clip that will go round', () => {
    const clip = { ...built.finds.find((find) => find.clip), id: 'a-clip', start: 48.5, span: 7.2 };
    expect(page(offer(fresh, [clip], now).desk)).toContain(`[Watch it](${clip.clip}#t=48.5,55.7) (7 seconds of it)`);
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

  it('gives up on a place whose clips don’t come, and says so', async () => {
    vi.stubGlobal('setTimeout', (go) => go());
    const clip = (k) => `https://cdn-uploads.huggingface.co/production/uploads/a/${k}.mp4`;
    const papers = Array.from({ length: 9 }, (_, k) => ({ paper: { id: `2702.0000${k}`, title: `Robot ${k}`, mediaUrls: [clip(k)], githubStars: 90, upvotes: k, authors: [{ name: 'Ada' }] } }));
    const ask = vi.fn((url) => reply(url.includes('daily_papers') ? papers : '', url.includes('daily_papers')));
    vi.stubGlobal('fetch', ask);
    const { finds, quiet } = await look({ known: () => false, now, pause });
    expect(finds).toEqual([]);
    expect(quiet).toContain(`${NAMES.papers} (HTTP 500)`);
    expect(ask.mock.calls.filter(([url]) => url.includes('cdn-uploads'))).toHaveLength(6);
  });
});
