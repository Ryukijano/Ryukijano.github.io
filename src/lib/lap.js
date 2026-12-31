import { FEED } from '../data/feed';

const kind = ({ end, print, title }) => (end ? 'end' : !print ? 'paper' : title ? 'print' : 'rest');

/**
 * The cards of one time round the feed. The first is as written, and opens on who this is.
 * Later ones deal the same cards out again, each into a place its own kind had, so
 * the pictures without words still come every few cards. The same every visit.
 */
export function lap(n) {
  if (!n) return FEED;
  let seed = n * 7919;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cards = FEED.slice(1);
  const decks = {};
  for (const card of cards) (decks[kind(card)] ??= []).push([random(), card]);
  for (const deck of Object.values(decks)) deck.sort(([a], [b]) => a - b);
  return cards.map((card) => decks[kind(card)].pop()[1]);
}
