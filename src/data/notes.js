/**
 * Notes, at /notes/<slug>. The prose is src/content/notes/<slug>.md; this is
 * what the page, the prerendered <head> and the sitemap need before the prose
 * arrives. Dates are publication dates; a note is revised in place.
 */
export const NOTES = [
  {
    slug: 'beige-pc',
    number: 1,
    kicker: 'Story',
    date: 'December 2026',
    title: 'From playing games to building systems',
    standfirst:
      'How an interest in video games turned into one in graphics cards, then in learning machines, and then in making things that can act. Not in a straight line, and not all for the same reason.',
    photo: true,
    scope:
      'A personal account. Each number comes from the paper, write-up or repository linked beside it.',
  },
];

export function findNote(slug) {
  return NOTES.find((note) => note.slug === slug) ?? null;
}
