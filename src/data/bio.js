/** Who, and where else to find them. The research record is in publications.js. */
export const ACADEMIC_PROFILES = {
  email: 'gyanateet@gmail.com',
  orcid: 'https://orcid.org/0009-0008-0480-9241',
  googleScholar: 'https://scholar.google.com/citations?user=fEb6N9sAAAAJ',
  x: 'https://x.com/gyanateet',
  linkedin: 'https://www.linkedin.com/in/gyanateet-dutta-386215192/',
  github: 'https://github.com/Ryukijano',
  huggingface: 'https://huggingface.co/Ryukijano',
  wandb: 'https://wandb.ai/ryukijano',
};

/** One line for search results and shared links. */
export const TAGLINE =
  'Gyanateet Dutta works on world models, robot policies, surgical video, GPU computing and quantum computing.';

/** The opening of the Research page. */
export const ACADEMIC_BIO = {
  role: 'Research technician, University of Leeds',
  statement:
    'I work on models that predict the physical world. I want to know how far their predictions hold, whether a robot can act on them, and what they cost to compute.',
};

/**
 * The opening of the home page: the work, then the person. `common` stands over
 * the selected work, which begins with whatever is newest.
 */
export const HOME_BIO = {
  statement: 'I build machine learning systems, GPU code and quantum circuits, and then I find out whether they work.',
  person: { lead: 'I got into most of it by', text: 'playing games and messing about with game engines and simulations', href: '/notes/beige-pc', end: '.' },
  common:
    'Every number here comes with its small print, and the links go to the code, the paper or the logbook.',
};

/** The end of the home page and of About, before the ways to reach me. */
export const INVITATION =
  'If you’re working on something similar, or want to build something together, write to me';

/** The short story on the home page. The long one is the note it links to. */
export const HOME_STORY = [
  'I grew up on games, and over the years I got more interested in what was inside them: the graphics, the physics, the hardware and the AI.',
  'I taught myself a lot of it from courses, notebooks and hackathons. Then came research at Leeds, where I’ve helped rebuild a burnt-out mill in VR and trained models to follow surgery on video.',
  'I also make music, and I follow graphics cards more closely than is strictly necessary.',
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
];
