/** The list the site was built with. */
export const BUILT = '/gateway.json';

/** Where a film of somebody's may come from, besides YouTube. */
const HOSTS = ['cdn-uploads.huggingface.co', 'assets.science.nasa.gov'];

const words = (text) => typeof text === 'string' && text.length > 0 && text.length < 400;
/** An address, with nothing in it that would mean something where it is written down. */
const https = (text, hosts) => {
  try {
    if (/[\s()<>"'\\]/.test(text)) return false;
    const { protocol, hostname } = new URL(text);
    return protocol === 'https:' && (!hosts || hosts.includes(hostname));
  } catch {
    return false;
  }
};

/** Whether the feed can show this find. What writes the list asks as well (scripts/gateway). */
export const sound = (find) =>
  [find?.id, find?.by, find?.title, find?.facts, find?.from].every(words) &&
  /^[\w.-]+$/.test(find.id) &&
  https(find.to) &&
  find.wide > 0.4 &&
  find.wide < 2.6 &&
  (find.film
    ? /^[\w-]{11}$/.test(find.film) && https(find.still, ['i.ytimg.com']) && Number.isInteger(find.start ?? 0) && !(find.start < 0)
    : https(find.clip, HOSTS) && find.start >= 0 && find.span > 0);
