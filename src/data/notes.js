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
    date: 'October 2026',
    title: 'A picture is something you build',
    standfirst:
      'Games and graphics got me into computers, and I never got out. A burnt mill, an operation on video and a quantum circuit do not look much alike, but I keep asking them the same question: how much do you need to see before you can build the rest?',
    scope:
      'A personal account. Each number comes from the paper, write-up or repository linked beside it.',
  },
];

export function findNote(slug) {
  return NOTES.find((note) => note.slug === slug) ?? null;
}
