/** Who, and where else to find them. The research record is in publications.js. */
export const ACADEMIC_PROFILES = {
  email: 'gyanateet@gmail.com',
  orcid: 'https://orcid.org/0009-0008-0480-9241',
  dblp: null,
  googleScholar: 'https://scholar.google.com/citations?user=fEb6N9sAAAAJ',
  x: 'https://x.com/gyanateet',
  linkedin: 'https://www.linkedin.com/in/gyanateet-dutta-386215192/',
  github: 'https://github.com/Ryukijano',
  huggingface: 'https://huggingface.co/Ryukijano',
  wandb: 'https://wandb.ai/ryukijano',
  ieee: 'https://doi.org/10.1109/isbi61048.2026.11515812',
};

/** One line for search results and shared links. */
export const TAGLINE =
  'Gyanateet Dutta builds and studies intelligent systems: world models, robotics, surgical AI, graphics and GPU computing, with earlier work in quantum algorithms.';

/** The opening of the Research page. */
export const ACADEMIC_BIO = {
  role: 'Research technician, University of Leeds',
  statement:
    'I study how models learn the structure of the physical world: what they can predict about it, whether those predictions lead to good decisions, and what it costs to compute them.',
};

/**
 * The opening of the home page: the work, then the person. `common` stands over
 * the selected work, which begins with whatever is newest.
 */
export const HOME_BIO = {
  statement: 'I build and study intelligent systems, from the GPU code they run on to the actions they choose.',
  role: 'I am a research technician at the University of Leeds. These are the subjects I keep coming back to.',
  person: { lead: 'It began with', text: 'playing games and messing about with game engines and simulations', href: '/notes/beige-pc', end: ', and I still play.' },
  common:
    'These run from a robot policy down to a single GPU instruction. What I like, in all of them, is to build a thing, measure it, and say where the measurement stops.',
};

/** The end of the home page and of About, before the ways to reach me. */
export const INVITATION =
  'If you are working on any of this and would like to compare notes, or build something together, write to me';

/** The short story on the home page. The long one is the note it links to. */
export const HOME_STORY = [
  'I grew up playing games and messing about with game engines and simulations. Over the years the interest moved to what they are made of: graphics, hardware, simulated physics, artificial intelligence.',
  'I taught myself a good deal of it from courses, notebooks and hackathons. Research at Leeds came next: a burnt mill to rebuild, an operation to follow.',
];

/** Everywhere else, grouped by what the reader will find there. */
export const ELSEWHERE = [
  {
    label: 'Code and models',
    links: [
      { label: 'GitHub', href: ACADEMIC_PROFILES.github },
      { label: 'Hugging Face', href: ACADEMIC_PROFILES.huggingface },
      { label: 'Weights & Biases', href: ACADEMIC_PROFILES.wandb },
      { label: 'Devpost', href: 'https://devpost.com/Ryukijano' },
    ],
  },
  {
    label: 'Quantum Buddies',
    links: [
      { label: 'Website', href: 'https://quantum-buddies.github.io' },
      { label: 'GitHub', href: 'https://github.com/Quantum-Buddies' },
    ],
  },
  {
    label: 'Research profiles',
    links: [
      { label: 'Google Scholar', href: ACADEMIC_PROFILES.googleScholar },
      { label: 'ORCID', href: ACADEMIC_PROFILES.orcid },
    ],
  },
  {
    label: 'Music, games and video',
    links: [
      { label: 'Know Me (Project 1)', href: 'https://soundcloud.com/user-294342891/know-me-project-1' },
      { label: 'SoundCloud', href: 'https://soundcloud.com/user-294342891/sets/running-wild-1' },
      { label: 'YouTube', href: 'https://www.youtube.com/channel/UCf1XZKm0A_LoZj6Y22fIfcg' },
      { label: 'Twitch', href: 'https://www.twitch.tv/ryukijano13' },
    ],
  },
  {
    label: 'Say hello',
    links: [
      { label: 'LinkedIn', href: ACADEMIC_PROFILES.linkedin },
      { label: 'X', href: ACADEMIC_PROFILES.x },
    ],
  },
];
