/**
 * The owner's desk: what waits for a thumbs-up, what is on the site, and what was refused.
 * All of it is worked out here from the last desk and the boxes the owner has ticked, so
 * that it can be tested without GitHub.
 *
 * A desk is { finds: [{ ...find, was: 'waiting' | 'on' | 'out', added }], off: { id: date } }.
 */
import { CHANNELS, barred } from './sources.mjs';

const DAY = 864e5;
const iso = (time) => new Date(time).toISOString().slice(0, 10);

/** On the site at once. A reader meets eight of them the first time round. */
const ROOM = 40;
/** News leaves after this many days, as long as this many are left. */
const NEWS = 90;
const LEAST = 24;
/** Waiting at once, and for how many days. What nobody has ticked by then was not wanted. */
const QUEUE = 20;
const PATIENCE = 45;

/** Kept as they are: a library's pieces don't go out of date. */
const OLD = new Set(['gallery', 'demo', 'nasa', ...CHANNELS.filter(({ old }) => old).map(({ from }) => from)]);

/** The first desk: everything the site was built with is on it. */
export const first = ({ finds }) => ({ finds: finds.map((find) => ({ ...find, was: 'on' })), off: {} });

/** What the boxes say, by id. Only a box at the start of a line counts, with the id this wrote beside it. */
export const ticks = (body) => new Map([...String(body ?? '').matchAll(/^- \[([ xX])\] <!-- ([\w.-]+) -->/gm)].map(([, tick, id]) => [id, tick !== ' ']));

/**
 * The desk after the owner has been at it. What is unticked comes out of the feed and stays
 * at hand until the desk is next cleared, in case the finger slipped. A find whose line is
 * gone stays as it was.
 */
export const heed = (desk, said, now) => ({
  ...desk,
  finds: desk.finds.map((find) => {
    const tick = said.get(find.id);
    if (tick && find.was !== 'on') return { ...find, was: 'on', added: iso(now) };
    return tick === false && find.was === 'on' ? { ...find, was: 'out' } : find;
  }),
});

/**
 * Clears what was unticked and what nobody wanted, and makes room: the oldest news goes first,
 * and after that whatever has been up longest. Of several from the same day it is one from the
 * place that has the most.
 */
export function clear(desk, now) {
  const age = ({ added }) => (now - Date.parse(added)) / DAY;
  const gone = new Set(desk.finds.filter((find) => find.was === 'out' || (find.was === 'waiting' && age(find) > PATIENCE)).map(({ id }) => id));
  const on = desk.finds.filter(({ was }) => was === 'on').sort((a, b) => (a.added + a.id < b.added + b.id ? -1 : 1));
  let left = on.length;
  const leave = (find) => gone.add(find.id) && left--;
  for (const find of on) if (!OLD.has(find.from) && age(find) > NEWS && left > LEAST) leave(find);
  while (left > ROOM) {
    const up = on.filter(({ id }) => !gone.has(id));
    const many = ({ from }) => up.filter((find) => find.from === from).length;
    leave(up.filter(({ added }) => added === up[0].added).reduce((a, b) => (many(b) > many(a) ? b : a)));
  }
  return { finds: desk.finds.filter(({ id }) => !gone.has(id)), off: { ...desk.off, ...Object.fromEntries([...gone].map((id) => [id, iso(now)])) } };
}

/**
 * The desk with the clips that still wait cut as they would be today, and without those no
 * part is chosen of any more. What is up stays as the owner saw it.
 */
export const recut = (desk, parts) => ({
  ...desk,
  finds: desk.finds.flatMap((find) => {
    if (find.was !== 'waiting' || !parts.has(find.id)) return [find];
    const part = parts.get(find.id);
    return part ? [{ ...find, ...part }] : [];
  }),
});

/** Whether the desk has had this before. Nothing is offered twice. */
export const knows = (desk) => {
  const ids = new Set([...desk.finds.flatMap(({ id, film }) => [id, film]), ...Object.keys(desk.off)]);
  return (id) => ids.has(id);
};

/** New finds go on top, as far as there is room for them. */
export function offer(desk, finds, now) {
  const known = knows(desk);
  const room = QUEUE - desk.finds.filter(({ was }) => was === 'waiting').length;
  const fresh = finds.filter(({ id, film }) => !known(id) && !(film && known(film))).slice(0, Math.max(0, room));
  return { desk: { ...desk, finds: [...fresh.map((find) => ({ ...find, was: 'waiting', added: iso(now) })), ...desk.finds] }, fresh };
}

/**
 * What YouTube says today about the films that are up: some are renamed, taken down, or shut
 * to other sites. Its rules ask for this every thirty days. A channel's film goes by its new
 * name, unless that is one that would not have been let in.
 */
export const renew = (desk, films) => ({
  ...desk,
  finds: desk.finds.flatMap((find) => {
    if (!find.film) return [find];
    const now = films.get(find.film);
    if (!now?.plays) return [];
    if (now.title === find.title || !CHANNELS.some(({ from }) => from === find.from)) return [find];
    return barred(now.title) ? [] : [{ ...find, title: now.title }];
  }),
});

/** The list the page reads. */
export const list = (desk, now) => ({ made: iso(now), finds: desk.finds.filter(({ was }) => was === 'on').map(({ was: _, ...find }) => find) });

/** Somebody else's words, which may not become a heading, a link, a picture or a call to anybody. */
const inert = (text) => text.replace(/[\\`*_{}[\]()<>#+!|~&@]|:(?=\/\/)|(?<=www)\./gi, (mark) => `&#${mark.charCodeAt(0)};${'@#:.'.includes(mark) ? '\u2060' : ''}`);

const line = ({ id, by, title, facts, film, clip, start, span, still, to, was }) => {
  // Of a clip the owner sees just the seconds that will go round.
  const watch = film ? `https://youtu.be/${film}` : `${clip}#t=${start},${Number((start + span).toFixed(1))}`;
  const words = `- [${was === 'on' ? 'x' : ' '}] <!-- ${id} --> **${inert(title)}**, by ${inert(by)}.`;
  if (was === 'on') return `${words} [Watch it](${watch})`;
  const picture = still ? `\n  <br><a href="${watch}"><img src="${still}" alt="" width="320"></a>` : '';
  const part = film ? '' : ` (${Math.round(span)} seconds of it)`;
  return `${words} ${inert(facts)} [Watch it](${watch})${part} · [Its page](${to})${picture}`;
};

/** The one issue the owner sees. */
export function page(desk, { quiet = [], key = true } = {}) {
  const [waiting, on] = ['waiting', 'on'].map((was) => desk.finds.filter((find) => find.was === was).map(line));
  return [
    'Tick what you like and it goes into the doomscroll within a few minutes. Untick it and it comes out again. What you don’t tick goes away by itself after six weeks. What you have ticked makes way for newer things after about three months, or later if little comes in. Anyone can read this page, but only your ticks count.',
    `### Waiting for your thumbs-up (${waiting.length})`,
    waiting.join('\n') || 'Nothing today.',
    `### In the doomscroll now (${on.length})`,
    on.join('\n') || 'Nothing.',
    [
      key ? null : 'YouTube isn’t being searched: there is no `YOUTUBE_API_KEY` among the repository’s secrets. `AGENTS.md` says how to make one.',
      quiet.length ? `Didn’t answer this time: ${quiet.map(inert).join(', ')}.` : null,
      'It looks for new things on Tuesdays and Fridays. Close this issue and it stops looking, and what is in the doomscroll stays.',
    ]
      .filter(Boolean)
      .join(' '),
  ].join('\n\n');
}

/** What reaches the owner's phone. */
export const call = (fresh, owner) => `@${owner} ${fresh.length === 1 ? 'One new find is' : `${fresh.length} new finds are`} waiting for your thumbs-up above: ${fresh.map(({ title }) => inert(title)).join(' · ')}`;
