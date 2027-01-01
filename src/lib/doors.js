/**
 * Other people's work, and where the feed opens a door to it. The feed is laid first and
 * stands by itself: without the list it is the owner's cards and nothing is missing.
 */
import { BUILT, sound } from './list';

export { default as Outside } from '../components/Outside';

/** The list as it stands today, which changes without the site being built again (scripts/gateway). */
const TODAY = 'https://raw.githubusercontent.com/ryukijano/ryukijano.github.io/gateway/gateway.json';

/**
 * The first time round a door opens after these cards, well apart. None stands beside a
 * picture without words or a recording, where a reader could mistake whose it is, and none
 * shows what the cards on either side are about.
 */
export const DOORS = {
  'beige-pc': [],
  'aws-ai-ml-scholar': ['robots'],
  'city-of-london-quantum-hackathon': ['robots'],
  'bradford-quantum-hackathon-2025': [],
  'multiview-diffusion-3d': ['3d'],
  'cuda-kernel-development': ['robots', 'worlds'],
  'nqcc-uk-quantum-hackathon': [],
  'quantum-error-correction': [],
};

/** After that, one door after this many of the owner's cards. */
const EVERY = 3;

/** As many doors apart as two things from one source are, at the least. */
const APART = 5;

/** Days for which something counts as just in, and is likelier to come early. */
const FRESH = 21;

/** The list, or nothing. */
export async function finds() {
  for (const list of window.location.hostname === 'ryukijano.github.io' ? [TODAY, BUILT] : [BUILT]) {
    try {
      const answer = await fetch(list, { credentials: 'omit', signal: AbortSignal.timeout(6000) });
      const all = (await answer.json()).finds.filter(sound);
      if (all.length) return all;
    } catch {
      // The next one, and after that the feed as it is.
    }
  }
  return [];
}

/** The list in the order of the day, the same for everybody: what has just come in is likelier to come early. */
function deck(list, day) {
  let seed = ((day * 7919) % 2147483646) + 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  random();
  return [...list]
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map((find) => [random() * (day - Date.parse(find.added) / 864e5 < FRESH ? 0.6 : 1), find])
    .sort(([a], [b]) => a - b)
    .map(([, find]) => find);
}

const wordless = ({ card }) => card.print && !card.title && !card.end;

/**
 * Lays the finds between the owner's cards, given as one list for each time round. Nothing
 * is laid before the card `from`, which the reader has passed, and nothing comes twice.
 * More times round change nothing in the ones before them.
 */
export function weave(laps, { list, day, from = 0 }) {
  const left = deck(list, day);
  const last = [];
  const draw = (not) => {
    const fits = (find) => !not.includes(find.on) && !last.slice(-APART).includes(find.from);
    // The first door opens on something that moves by itself.
    let k = last.length ? -1 : left.findIndex((find) => find.clip && fits(find));
    if (k < 0) k = left.findIndex(fits);
    if (k < 0) return null;
    last.push(left[k].from);
    return left.splice(k, 1)[0];
  };
  let passed = 0;
  return laps.flatMap((cards, round) => {
    let since = 0;
    return cards.flatMap((own, k) => {
      const next = cards[k + 1];
      since += 1;
      const door = round ? since >= EVERY && next && !wordless(own) && !wordless(next) && [] : DOORS[own.card.id];
      if (passed++ < from || !door) return [own];
      const find = draw(door);
      if (!find) return [own];
      since = 0;
      return [own, { ...own, find }];
    });
  });
}
