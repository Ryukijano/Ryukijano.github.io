/** The one line of facts under a find, and the other small things a card says. Nothing here praises anything. */

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const day = (date) => DAY.format(new Date(date));

/** Eight, eleven, eighteen and the eighties begin with a vowel. */
const an = (n) => (/^(8|11$|18$)/.test(String(n)) ? 'An' : 'A');

/** “A 45-second video”, “An 8-minute video”, or “A video” where nobody says how long it is. */
export function length(seconds, what = 'video') {
  if (!seconds) return `A ${what}`;
  const short = seconds < 90;
  const n = short ? Math.max(5, Math.round(seconds / 5) * 5) : Math.round(seconds / 60);
  return `${an(n)} ${n}-${short ? 'second' : 'minute'} ${what}`;
}

/** One name, two names, or the first and how many others. */
export function people(names) {
  const [first, ...others] = names;
  if (others.length < 2) return names.join(' and ');
  return `${first} and ${others.length} others`;
}

export const FACTS = {
  channel: ({ seconds, date }) => `${length(seconds)}, on YouTube since ${day(date)}.`,
  paper: ({ date }) => `A preprint${date ? `, on arXiv since ${day(date)}` : ' on arXiv'}. The video is from its page on Hugging Face.`,
  gallery: ({ seconds, year }) => `${length(seconds)} from the Gallery of Fluid Motion, ${year}. CC BY-NC 4.0.`,
  demo: ({ seconds, size, year }) => `${length(seconds)} from the demoscene, ${year}. Everything in it comes out of a program of ${size} kB.`,
  nasa: ({ date, credit, title, what = /simulat/i.test(title) ? 'simulation' : /visuali[sz]/i.test(title) ? 'visualisation' : 'video' }) => `A ${what}, on NASA’s site since ${day(date)}. Credit: ${credit}.`,
};

/** What a page sends instead of letters. */
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…' };

/** Somebody else's text as plain text: no tags, no marks that can't be seen, one line. */
export const plain = (text) =>
  String(text ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, ten, hex, name) => (name ? (ENTITIES[name] ?? all) : String.fromCodePoint(Math.min(0x10ffff, ten ? Number(ten) : parseInt(hex, 16)))))
    .replace(/\s+/g, ' ')
    .replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Cs}]/gu, '')
    .trim();

/** A name with the tags cut off that only help a film to be found. One by itself may be part of the sentence. */
export const named = (title) => plain(title).replace(/(?:\s+#[\p{L}\p{N}_]+){2,}$/u, '');

/** Whom NASA names under a picture, without the music and the links that follow on. Nobody, if part of it belongs to somebody else. */
export function credit(page) {
  const said = plain(page.match(/Credits?:([\s\S]*?)<\/(?:div|p|figcaption)>/)?.[1]);
  const [names] = said.split(/Music\b|Watch this|Alt text|Visual desc|Please note|(?:For )?complete transcript|\(opens in/i);
  const who = names.replace(/[\s.,]+$/, '');
  return who.length > 3 && who.length <= 150 && !/copyright|©/i.test(said) ? who : null;
}
