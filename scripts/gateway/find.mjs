/**
 * Goes round the sources and brings back what is new, as the cards will show it. Everything
 * it reads was written by somebody else, and is only ever text and numbers here.
 */
import { gunzipSync } from 'node:zlib';
import { sound } from '../../src/lib/list.js';
import { CHANNELS, NAMES, barred, subject } from './sources.mjs';
import { FACTS, credit, named, people, plain } from './words.mjs';

const DAY = 864e5;
/** Days back that count as new. Papers are given time to gather stars. */
const NEW = 21;
/** From one source, in one go, and from all of them. */
const EACH = 2;
const MOST = 8;
/**
 * A clip goes round after this many seconds at the most. A browser reads on past that, so from
 * where it starts no more than this many bytes may be left: with more, it fetches them all
 * again each time round.
 */
const ROUND = 20;
const AHEAD = 10e6;
/** And for no fewer. */
const LEAST = 4;
/** As many of one place's clips may fail before it counts as down. Each is waited for. */
const LET = 2;

const iso = (time) => new Date(time).toISOString().slice(0, 10);

/** Asks twice. What a server says when it refuses is not repeated, only the number. */
async function get(url, { headers, type = 'text', waits = 1500 } = {}) {
  for (let again = false; ; again = true) {
    try {
      const answer = await fetch(url, { headers: { 'user-agent': 'feed reader', ...headers }, signal: AbortSignal.timeout(40_000) });
      if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
      return type === 'whole' ? answer : await answer[type]();
    } catch (error) {
      if (again) throw error;
      await new Promise((done) => setTimeout(done, waits));
    }
  }
}

const there = async (url) => (await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(15_000) }).catch(() => ({}))).ok;

/** The boxes inside one stretch of an MP4. */
function* boxes(bytes, from = 0, to = bytes.length) {
  for (let at = from; at + 8 <= to; ) {
    const size = bytes.readUInt32BE(at);
    if (size < 8) return;
    yield { name: bytes.toString('latin1', at + 4, at + 8), from: at + 8, to: Math.min(to, at + size) };
    at += size;
  }
}

/** How long a film is, its shape and its kind, and how many bytes of picture each second of it has, out of its own index. */
export function measure(moov) {
  const film = {};
  const at = (spot) => moov.readUInt32BE(spot);
  const weigh = ({ beat, lasts, sizes, codec, w, h }) => {
    const load = [];
    let time = 0;
    let k = 0;
    for (const [count, each] of beat ? (lasts ?? []) : [])
      for (let i = 0; i < count && k < (sizes?.length ?? 0) && time < 600 * beat; i++, k++, time += each) {
        const second = Math.floor(time / beat);
        while (load.length <= second) load.push(0);
        load[second] += sizes[k];
      }
    return { w, h, codec, load };
  };
  const walk = (from, to, track) => {
    for (const box of boxes(moov, from, to)) {
      const wide = moov[box.from] === 1;
      if (box.name === 'mvhd') film.seconds = wide ? Number(moov.readBigUInt64BE(box.from + 24)) / moov.readUInt32BE(box.from + 20) : moov.readUInt32BE(box.from + 16) / moov.readUInt32BE(box.from + 12);
      else if (box.name === 'tkhd') {
        const [w, h] = [moov.readUInt32BE(box.to - 8) / 65536, moov.readUInt32BE(box.to - 4) / 65536];
        // A phone held upright films lying down, and says so here.
        const turned = moov.readInt32BE(box.to - 40) !== 0;
        Object.assign(track, turned ? { w: h, h: w } : { w, h });
      } else if (box.name === 'stsd') track.codec = moov.toString('latin1', box.from + 12, box.from + 16);
      else if (box.name === 'mdhd') track.beat = at(box.from + (wide ? 20 : 12));
      // What counts itself is believed only as far as its box goes.
      else if (box.name === 'stts') track.lasts = Array.from({ length: Math.min(at(box.from + 4), (box.to - box.from - 8) >> 3) }, (_, i) => [at(box.from + 8 + 8 * i), at(box.from + 12 + 8 * i)]);
      else if (box.name === 'stsz') track.sizes = Array.from({ length: Math.min(at(box.from + 8), (box.to - box.from - 12) >> 2) }, (_, i) => at(box.from + 12 + 4 * i));
      else if (box.name === 'trak') {
        const inner = {};
        walk(box.from, box.to, inner);
        if (inner.w && inner.h) Object.assign(film, weigh(inner));
      } else if (['mdia', 'minf', 'stbl'].includes(box.name)) walk(box.from, box.to, track);
    }
  };
  walk(0, moov.length, {});
  return film;
}

async function probe(url) {
  const part = async (from, to) => {
    const answer = await get(url, { type: 'whole', headers: { range: `bytes=${from}-${to}` } });
    const size = Number(answer.headers.get('content-range')?.split('/')[1]);
    if (answer.status !== 206 || !size) throw new Error('sends no parts');
    return [Buffer.from(await answer.arrayBuffer()), size];
  };
  for (let at = 0, tries = 0; tries < 12; tries++) {
    const [head, size] = await part(at, at + 15);
    if (head.length < 16) return null;
    const length = head.readUInt32BE(0) === 1 ? Number(head.readBigUInt64BE(8)) : head.readUInt32BE(0);
    const name = head.toString('latin1', 4, 8);
    if (name === 'moov') {
      if (length > 4e6) return null;
      const [moov] = await part(at + 8, at + length - 1);
      return { ...measure(moov), size };
    }
    at += length;
    if (length < 8 || at >= size) return null;
  }
  return null;
}

/** The same, or nothing for the odd one that can't be had. */
function prober() {
  let failed = 0;
  return (url) =>
    probe(url).catch((error) => {
      failed += 1;
      if (failed > LET) throw error;
      return null;
    });
}

/**
 * Where the most happens for the longest. A second of writing on a plain ground takes next to
 * nothing to store, so titles, credits and slides show in the sizes alone.
 */
function liveliest({ seconds, size, load }, first) {
  const full = load.with(-1, load.at(-1) / Math.max(0.1, Math.min(1, seconds - load.length + 1)));
  const picture = load.reduce((sum, bytes) => sum + bytes, 0);
  // The sound takes about the same all the way through.
  const sound = Math.max(0, size - picture) / load.length;
  // Against the mean too, for a film where next to nothing happens most of the time.
  const enough = Math.max(full.toSorted((a, b) => a - b)[Math.floor(full.length * 0.9)], picture / load.length) / 4;
  let left = size;
  let best = { span: 0 };
  full.forEach((_, start) => {
    const near = start >= first && left <= AHEAD;
    left -= load[start] + sound;
    if (!near) return;
    let span = 0;
    let sum = 0;
    while (span < ROUND && full[start + span] >= enough) sum += full[start + span++];
    // The last second is seldom a whole one.
    span = Math.min(span, seconds - start);
    if (span > best.span || (span === best.span && sum > best.sum)) best = { start, span, sum };
  });
  return best;
}

/** A clip every browser plays, that isn't a deck of slides, and the part of it that goes round. Or nothing. */
export function cut(film) {
  const { seconds, w, h, codec, size, load } = film;
  if (codec !== 'avc1' || !(seconds >= LEAST) || seconds > 240 || h > 1440 || w > 2560) return null;
  // Fewer bits than this to a pixel, and in most of them nothing moves but the next slide.
  if ((size * 8) / seconds / (w * h) < 0.8) return null;
  const first = seconds > 24 ? Math.round(seconds * 0.2) : 0;
  // A short film goes round whole. And a few keep no sizes in their index: of those it is the
  // first part that is near enough to the end.
  const whole = seconds <= ROUND && size <= AHEAD;
  const { start, span: most } = load?.some(Boolean) && !whole ? liveliest(film, first) : { start: Math.max(first, Math.ceil(seconds * (1 - AHEAD / size))), span: ROUND };
  const span = Math.min(most, seconds - start);
  if (!(span >= LEAST)) return null;
  return { wide: Number((w / h).toFixed(4)), start, span: Number(span.toFixed(1)) };
}

/** Made for looking round in, and bent out of shape where it lies flat. A "360" that isn't twice as wide as it is high is the camera going once round. */
export const around = (clip, { w, h }) => /360[^/]*$/.test(clip) && w === 2 * h;

/**
 * The part of each clip that would be chosen today, or null if none would, by id. What can't
 * be had is left out. All at once, since a place that is down takes its time.
 */
export async function parts(finds) {
  const all = await Promise.all(finds.map(async ({ id, clip }) => [id, clip && (await probe(clip).catch(() => null))]));
  return new Map(all.filter(([, film]) => film).map(([id, film]) => [id, cut(film)]));
}

/** What a film on YouTube looks like, from the three frames YouTube takes of each. */
export async function still(film) {
  const at = (name) => `https://i.ytimg.com/vi/${film}/${name}2.jpg`;
  if (await there(at('oar'))) return { still: at('oar'), wide: 0.5625 };
  return { still: at((await there(at('maxres'))) ? 'maxres' : 'hq'), wide: 1.7778 };
}

/** YouTube's own list of films: what they are called today, how long they are, and whether they may play elsewhere. */
export async function films(ids, key) {
  const all = new Map();
  for (let k = 0; k < ids.length; k += 50) {
    const query = new URLSearchParams({ part: 'snippet,contentDetails,status', id: ids.slice(k, k + 50).join() });
    const { items } = await get(`https://www.googleapis.com/youtube/v3/videos?${query}`, { type: 'json', headers: { 'x-goog-api-key': key } });
    for (const { id, snippet, contentDetails, status } of items) {
      const [, h = 0, m = 0, s = 0] = contentDetails.duration?.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/)?.map((n) => n && Number(n)) ?? [];
      all.set(id, { title: named(snippet.title), date: iso(snippet.publishedAt), seconds: h * 3600 + m * 60 + s, plays: status.embeddable && status.privacyStatus === 'public' && !status.madeForKids && snippet.liveBroadcastContent === 'none' });
    }
  }
  return all;
}

/** In no order, and another one each time. */
const shuffled = (list, random) => list.map((one) => [random(), one]).sort(([a], [b]) => a - b).map(([, one]) => one);

const READ = {
  async channel(source, { key, known, now, random }) {
    const query = new URLSearchParams({ part: 'contentDetails', maxResults: source.old ? 50 : 25, playlistId: source.list });
    const { items } = await get(`https://www.googleapis.com/youtube/v3/playlistItems?${query}`, { type: 'json', headers: { 'x-goog-api-key': key } });
    const seen = await films(items.map(({ contentDetails }) => contentDetails.videoId).filter((id) => !known(id)), key);
    const fits = [...seen].filter(
      ([, { title, date, seconds, plays }]) =>
        plays && seconds >= 10 && seconds <= (source.most ?? 900) && !source.not?.test(title) && (source.only?.test(title) ?? true) && !barred(title) && (source.old || now - Date.parse(date) < NEW * DAY),
    );
    const some = (source.old ? shuffled(fits, random) : fits).slice(0, source.old ? 1 : EACH);
    return Promise.all(
      some.map(async ([film, { title, date, seconds }]) => ({
        id: film,
        by: source.by,
        title,
        facts: FACTS.channel({ seconds, date }),
        to: `https://www.youtube.com/watch?v=${film}`,
        on: source.on,
        film,
        seconds,
        ...(await still(film)),
      })),
    );
  },

  async papers(source, { known, now }) {
    const found = [];
    for (let back = 0; back < NEW; back++) {
      const list = await get(`https://huggingface.co/api/daily_papers?date=${iso(now - back * DAY)}&limit=100`, { type: 'json' }).catch((error) => {
        // Today's may not be there yet.
        if (back) throw error;
        return [];
      });
      for (const { paper } of list) {
        const title = plain(paper.title);
        const clips = (paper.mediaUrls ?? []).filter((url) => /^https:\/\/cdn-uploads\.huggingface\.co\/[^?#]+\.mp4$/.test(url));
        const on = subject({ ...paper, title });
        if (!clips.length || !on || !(paper.githubStars >= 50) || barred(title, 'papers') || known(paper.id)) continue;
        found.push({ paper, title, clip: clips[0], on });
      }
    }
    found.sort((a, b) => b.paper.upvotes - a.paper.upvotes);
    const taken = [];
    const ask = prober();
    for (const one of found) {
      const film = taken.length < EACH && (await ask(one.clip));
      const piece = film && cut(film);
      if (piece) taken.push({ ...one, piece });
    }
    if (!taken.length) return [];
    // Hugging Face is a day off now and then, and may have the names in another order.
    const query = new URLSearchParams({ id_list: taken.map(({ paper }) => paper.id).join() });
    const said = await get(`https://export.arxiv.org/api/query?${query}`).then(preprints, () => new Map());
    return taken.map(({ paper, title, clip, on, piece }) => {
      const { date, names = paper.authors.map(({ name }) => plain(name)) } = said.get(paper.id) ?? {};
      return { id: paper.id, by: people(names), title, facts: FACTS.paper({ date }), to: `https://huggingface.co/papers/${paper.id}`, on, clip, ...piece };
    });
  },

  async gallery(source, { known, now, random, pause }) {
    const site = 'https://gfm.aps.org';
    // It meets in late November, and keeps every year.
    const years = [0, 1, 2, 3].map((back) => new Date(now - 335 * DAY).getUTCFullYear() - back);
    const year = years.slice().sort(() => random() - 0.5)[0];
    const page = await get(`${site}/meetings/dfd-${year}`);
    const won = page.split('<h3>').filter((part) => /^[^<]*Award Winners \(Video\)/.test(part));
    const entries = [...new Set(won.flatMap((part) => [...part.matchAll(/href="(\/meetings\/dfd-\d{4}\/([\da-f]{24}))"/g)].map(([, path]) => path)))].filter((path) => !known(path.split('/').pop()));
    if (!won.length) throw new Error('has no winners');
    if (!entries.length) return [];
    const path = shuffled(entries, random)[0];
    await pause(10_000);
    return [entry(await get(site + path), { path, year, to: site + path })].filter(Boolean);
  },

  async demo(source, { known, now, random }) {
    const { dumps } = await get('https://data.pouet.net/json.php', { type: 'json' });
    const url = Object.keys(dumps)
      .sort()
      .reverse()
      .map((day) => dumps[day].prods?.url)
      .find((link) => /^https:\/\/data\.pouet\.net\/[\w./-]+\.json\.gz$/.test(link));
    const { prods } = JSON.parse(gunzipSync(Buffer.from(await get(url, { type: 'arrayBuffer' }))));
    return shuffled(
      prods.map((prod) => demo(prod, now)).filter((find) => find && !known(find.id)),
      random,
    ).slice(0, 1);
  },

  async nasa(source, { known, random }) {
    const posts = await get('https://science.nasa.gov/wp-json/wp/v2/posts?science-org=26105&per_page=71&orderby=date&_fields=slug,date,link,title,content.rendered', { type: 'json' });
    const ask = prober();
    for (const post of shuffled(posts.filter(({ slug }) => !known(slug)), random).slice(0, 5)) {
      const text = post.content.rendered;
      const who = credit(text);
      const title = plain(post.title.rendered);
      if (!who || barred(title)) continue;
      for (const clip of [...new Set(text.match(/https:\/\/assets\.science\.nasa\.gov\/[^"\s?]+\.mp4/g))].slice(0, 6)) {
        const film = await ask(clip);
        const piece = film && !around(clip, film) && cut(film);
        if (piece) return [{ id: post.slug, by: 'NASA’s Scientific Visualization Studio', title, facts: FACTS.nasa({ date: post.date, credit: who, title }), to: post.link, on: 'space', clip, ...piece }];
      }
    }
    return [];
  },
};

/** What arXiv says of each paper: the day it came, and who wrote it. */
export const preprints = (feed) =>
  new Map(
    [...feed.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].flatMap(([, one]) => {
      const id = one.match(/<id>[^<]*\/abs\/([\d.]+)v\d+<\/id>/)?.[1];
      const date = one.match(/<published>(\d{4}-\d\d-\d\d)/)?.[1];
      const names = [...one.matchAll(/<name>([^<]+)<\/name>/g)].map(([, name]) => plain(name));
      return id && date && names.length ? [[id, { date, names }]] : [];
    }),
  );

/** One film of the gallery, from its own page. */
export function entry(page, { path, year, to }) {
  const film = page.match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})/)?.[1];
  const title = plain(page.match(/V-?\d+:\s*([^<]{3,200})</)?.[1]);
  const names = page.match(/<section class="authors">[\s\S]*?<\/ul>/)?.[0] ?? '';
  const authors = [...names.matchAll(/<li>([^<]+?),?\s*</g)].map(([, name]) => plain(name));
  if (!film || !title || !authors.length) return null;
  return { id: path.split('/').pop(), by: people(authors), title, facts: FACTS.gallery({ year }), year, to, on: 'fluids', film };
}

/** A program of a few thousand bytes that its peers liked, with a film of it. */
export function demo(prod, now) {
  const size = prod.type?.split(',').map((type) => type.match(/^(1|4|8|16|64)k$/)?.[1]).find(Boolean);
  const film = prod.downloadLinks?.map(({ link }) => link.match(/(?:youtube\.com\/watch\?(?:[^#]*&)?v=|youtu\.be\/)([\w-]{11})/)?.[1]).find(Boolean);
  const [up, down, year] = [Number(prod.voteup), Number(prod.votedown), Number(prod.releaseDate?.slice(0, 4))];
  const title = plain(prod.name);
  if (!size || !film || !(up >= 30) || up < 10 * down || !(year >= 2024) || Date.parse(prod.releaseDate) > now || barred(`${title} ${prod.groups.map(({ name }) => name).join(' ')}`)) return null;
  const by = people(prod.groups.map(({ name }) => plain(name)));
  if (!by) return null;
  return { id: `pouet-${prod.id}`, by, title, facts: FACTS.demo({ size, year }), size, year, to: `https://www.pouet.net/prod.php?which=${Number(prod.id)}`, on: 'graphics', film };
}

/** What a find from the gallery or from Pouët still needs: a picture, and its length where YouTube may be asked. */
async function finish(find, key) {
  if (!find.film || find.still) return find;
  const { year, size, ...rest } = find;
  const about = key ? (await films([find.film], key)).get(find.film) : null;
  if (key && !about?.plays) return null;
  const seconds = about?.seconds;
  return { ...rest, ...(seconds ? { seconds } : null), facts: FACTS[find.from]({ seconds, year, size }), ...(await still(find.film)) };
}

/**
 * Everything new, a few at a time, and who didn't answer. A source that is down takes
 * nothing else with it. Without a key YouTube's channels are left out.
 */
export async function look({ key, known, now = Date.now(), random = Math.random, pause = (ms) => new Promise((done) => setTimeout(done, ms)) }) {
  const sources = [...(key ? CHANNELS.map((channel) => ({ ...channel, read: 'channel' })) : []), ...Object.keys(READ).filter((from) => NAMES[from]).map((from) => ({ from, read: from }))];
  const quiet = [];
  const found = await Promise.all(
    sources.map(async (source) => {
      try {
        const finds = (await READ[source.read](source, { key, known, now, random, pause })).map((find) => ({ ...find, from: source.from }));
        return (await Promise.all(finds.map((find) => finish(find, key)))).filter((find) => find && sound(find));
      } catch (error) {
        quiet.push(`${NAMES[source.from]} (${error.message})`);
        return [];
      }
    }),
  );
  // One from each before a second from any.
  const turns = Array.from({ length: EACH }, (_, turn) => shuffled(found.map((finds) => finds[turn]).filter(Boolean), random)).flat();
  return { finds: turns.slice(0, MOST), quiet };
}
