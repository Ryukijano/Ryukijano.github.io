export const PUBLICATIONS = [
  {
    title:
      'Self-Supervised Vision Transformer for Surgical Phase Recognition in Endoscopic Submucosal Dissection',
    authors: ['G. Dutta', 'A. Hammad', 'T. Archer', 'Q. Dou', 'N. Mohammed', 'S. Ali'],
    venue: 'IEEE International Symposium on Biomedical Imaging (ISBI)',
    year: 2026,
    type: 'conference',
    arxiv: null,
    doi: '10.1109/isbi61048.2026.11515812',
    pdfUrl: null,
    codeUrl: 'https://github.com/Ryukijano/DINOEndo',
    note: '89.5% accuracy on the patient test set and 90.0% on the porcine one.',
    bibtex: `@inproceedings{dutta2026selfsupervised,
  title={Self-Supervised Vision Transformer for Surgical Phase Recognition in Endoscopic Submucosal Dissection},
  author={Dutta, Gyanateet and Hammad, Aya and Archer, Thomas and Dou, Qi and Mohammed, Noor and Ali, Sharib},
  booktitle={IEEE ISBI 2026},
  year={2026},
  doi={10.1109/isbi61048.2026.11515812}
}`,
  },
  {
    title: 'Improved Pothole Detection Using YOLOv7 and ESRGAN',
    authors: ['N. K. Rout', 'G. Dutta', 'V. Sinha', 'A. Dey', 'S. Mukherjee', 'G. Gupta'],
    venue: 'arXiv preprint',
    year: 2024,
    type: 'preprint',
    arxiv: '2401.08588',
    doi: null,
    pdfUrl: 'https://arxiv.org/abs/2401.08588',
    codeUrl: 'https://github.com/Ryukijano/ESRGAN_AND_YOLOV7',
    note: 'Preprint, not peer reviewed. Submitted in November 2023.',
    bibtex: `@article{rout2024pothole,
  title={Improved Pothole Detection Using YOLOv7 and ESRGAN},
  author={Rout, Nirmal Kumar and Dutta, Gyanateet and Sinha, Varun and Dey, Arghadeep and Mukherjee, Subhrangshu and Gupta, Gopal},
  journal={arXiv preprint arXiv:2401.08588},
  year={2024},
  eprint={2401.08588},
  archivePrefix={arXiv},
  primaryClass={cs.CV}
}`,
  },
  {
    title: 'Solving The Travelling Salesmen Problem using HNN and HNN-SA algorithms',
    authors: ['G. Dutta'],
    venue: 'arXiv preprint',
    year: 2022,
    type: 'preprint',
    arxiv: '2202.13746',
    doi: null,
    pdfUrl: 'https://arxiv.org/abs/2202.13746',
    codeUrl: null,
    note: 'Preprint, not peer reviewed.',
    bibtex: `@article{dutta2022tsp,
  title={Solving The Travelling Salesmen Problem using HNN and HNN-SA algorithms},
  author={Dutta, Gyanateet},
  journal={arXiv preprint arXiv:2202.13746},
  year={2022},
  eprint={2202.13746},
  archivePrefix={arXiv},
  primaryClass={cs.AI}
}`,
  },
];

export const RESEARCH_TIMELINE = [
  { year: 2026, title: 'First-author paper on surgical phase recognition', org: 'IEEE ISBI' },
  { year: 2026, title: 'H-cGQE, for the Global Industry Challenge', org: 'Quantum Buddies' },
  { year: 2025, title: 'Research technician, from November', org: 'AIMS, University of Leeds' },
  { year: 2025, title: 'First place in the healthcare track', org: 'Bradford Quantum Hackathon' },
  { year: 2025, title: 'Finalist, Lord Mayor’s Quantum Hackathon', org: 'City of London' },
  { year: 2025, title: 'First place in the Quantum Rings virtual challenge', org: 'YQuantum' },
  { year: 2025, title: 'Research intern, March to November', org: 'AIMS, University of Leeds' },
  { year: 2024, title: 'Research assistant on the Dalton Mills reconstruction', org: 'HELIX XR, University of Leeds' },
  { year: 2024, title: 'MSc Advanced Computer Science (Artificial Intelligence)', org: 'University of Leeds' },
  { year: 2024, title: 'Preprint on pothole detection', org: 'arXiv:2401.08588' },
  { year: 2023, title: 'B.Tech Computer Science', org: 'KIIT University' },
  { year: 2022, title: 'First preprint, on Hopfield networks', org: 'arXiv:2202.13746' },
];

export const EDUCATION = [
  {
    years: '2023–2024',
    title: 'MSc Advanced Computer Science (Artificial Intelligence)',
    org: 'University of Leeds',
  },
  {
    years: '2019–2023',
    title: 'B.Tech Computer Science',
    org: 'KIIT University, Bhubaneswar',
    note: 'CGPA 9.23 out of 10.',
  },
];

export const RESEARCH_INTERESTS = [
  'Surgical video with few labels',
  'world models',
  '3D reconstruction from photographs',
  'quantum circuits for chemistry',
];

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
