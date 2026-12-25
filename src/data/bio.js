/** Who, and where else to find them. The research record is in publications.js. */
export const ACADEMIC_PROFILES = {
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

export const ACADEMIC_BIO = {
  name: 'Gyanateet Dutta',
  role: 'Research technician, AI in Medicine and Surgery, University of Leeds',
  statement:
    'I work on two questions: what a model can learn from surgical video when only a few of the frames are labelled, and whether a model can design a quantum circuit worth running.',
};

export const HOME_BIO = {
  name: 'Gyanateet Dutta',
  statement: 'I work on surgical video and robot learning at the University of Leeds. Games and graphics got me into computing.',
  // The first link on the page is a piece of work, not a menu.
  first: {
    lead: 'Start with the ISBI 2026 paper on',
    text: 'naming the phase of an operation from its video',
    href: '/work/aims-surgical-phase-detection',
  },
};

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
