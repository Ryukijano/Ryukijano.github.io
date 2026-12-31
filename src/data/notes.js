/**
 * Notes, at /notes/<slug>. The prose is src/content/notes/<slug>.md; this is
 * what the page, the prerendered <head> and the sitemap need before the prose
 * arrives. Dates are publication dates; a note is revised in place.
 */
export const NOTES = [
  {
    slug: 'beige-pc',
    date: 'December 2026',
    title: 'From playing games to building systems',
    standfirst:
      'How I went from video games to graphics cards, machine learning and robots, and came to quantum computing by a different route.',
    photo: true,
    print: 'meadow',
  },
];

export function findNote(slug) {
  return NOTES.find((note) => note.slug === slug) ?? null;
}
