/**
 * The thirty-seven prints. Every one plays a loop; what stands here is added to it.
 *
 * Nineteen came with an animation, rebuilt at the size of the still by
 * scripts/make-loops.py, and eighteen without. scripts/make-motion.py moves all of
 * them, the first with or without what came with them. What is laid over a loop
 * moves what the loop leaves at rest.
 * Decoration, never evidence: a print is not captioned as a result, and no
 * caption says why it opens the project it does. scripts/make-prints.mjs cuts the stills
 * and motion masks from redesign/source-images; src/lib/ink.js draws them.
 *
 *   twinkle cells across the picture that breathe independently
 *   focus   which part is kept when the picture is cropped to run across a page,
 *           from 0.3 for its top to 0.7 for its foot
 *   whole   its sides are never cut: on a narrow page the strip gets lower instead
 *   alt     said wherever it hangs, for a picture that has to be credited
 */
export const PRINTS = {
  cove: { w: 563, h: 1000, focus: 0.63 },
  pine: { w: 563, h: 1000, focus: 0.55 },
  shrine: { w: 427, h: 640, focus: 0.55 },
  cloud: { w: 736, h: 736, focus: 0.42 },
  isoline: { w: 563, h: 1000, twinkle: 60, focus: 0.56 },
  savanna: { w: 735, h: 554, focus: 0.72 },
  blossom: { w: 736, h: 997, twinkle: 50, focus: 0.5 },
  dusk: { w: 563, h: 450, focus: 0.543 },
  palms: { w: 563, h: 1000, focus: 0.66 },
  canopy: { w: 736, h: 981, focus: 0.4 },
  wires: { w: 667, h: 1000, focus: 0.34 },
  ridges: { w: 563, h: 1000, focus: 0.6 },
  orbit: { w: 500, h: 1000, twinkle: 70, focus: 0.58 },
  rail: { w: 736, h: 920, twinkle: 24, focus: 0.36 },
  signal: { w: 563, h: 1000, twinkle: 12, focus: 0.18 },
  contact: { w: 448, h: 1000, focus: 0.49 },
  frames: { w: 736, h: 736, focus: 0.45 },
  paint: { w: 667, h: 1000, focus: 0.42 },
  garden: { w: 667, h: 1000, focus: 0.72 },
  shore: { w: 631, h: 831, focus: 0.36 },
  moon: { w: 720, h: 1280, focus: 0.44 },
  agate: { w: 640, h: 1141, focus: 0.4 },
  reeds: { w: 736, h: 980, focus: 0.4 },
  torii: { w: 533, h: 1300, focus: 0.49 },
  meadow: { w: 960, h: 1201, focus: 0.7 },
  hall: { w: 736, h: 1104, focus: 0.5 },
  harbour: { w: 736, h: 981, focus: 0.45 },
  tower: { w: 880, h: 1564, focus: 0.33 },
  tiles: { w: 736, h: 874, focus: 0.5 },
  canal: { w: 736, h: 920, focus: 0.4 },
  crossing: { w: 736, h: 610, focus: 0.5 },
  offline: { w: 690, h: 1380, focus: 0.48 },
  river: { w: 1200, h: 1593, focus: 0.5 },
  street: { w: 736, h: 1040, focus: 0.5 },
  board: { w: 736, h: 1308, focus: 0.547 },
  glitch: { w: 736, h: 370, focus: 0.7 },
  archive: {
    w: 736,
    h: 410,
    focus: 0.3,
    whole: true,
    alt: 'Hundreds of small pictures from a museum’s archive, piled into a hill and rising from its top as a flock. A slide on Unsupervised, Machine Hallucinations: MoMA, by Refik Anadol Studio.',
  },
};

export const printSrc = (id) => `/assets/prints/${id}.webp`;
export const loopSrc = (id, type) => `/assets/prints/${id}.${type}`;
/** The same loop as a small animated image, where the browser will not play video by itself. */
export const smallSrc = (id) => `/assets/prints/${id}-small.webp`;
export const maskSrc = (id) => `/assets/prints/${id}-motion.png`;

/** The light and dark stocks each open on their own print. */
export const HERO = { light: 'cove', dark: 'pine' };
export const HERO_ALT = {
  light: 'A woodblock print of a rocky cove: low cloud over a blue headland, surf running up to a beached boat.',
  dark: 'A print of an armoured figure resting under a pine by the sea at night, below a red moon.',
};

/** Each year on the work page opens on its own print. */
export const YEAR_PRINTS = {
  2026: 'tower',
  2025: 'moon',
  2024: 'blossom',
  2023: 'palms',
  2022: 'dusk',
  undated: 'paint',
};

/**
 * The print a project's page opens on, where one shows what the work is about.
 * A project that has no honest match opens on plain paper: to take a print off a
 * page, take its line out. Nothing about patients, a fire or a sick child has one.
 */
export const PROJECT_PRINTS = {
  xraybot: 'frames',
  warpphysics: 'ridges',
  branchrt: 'canopy',
  'cuda-blackwell-labs': 'rail',
  'cuda-kernel-development': 'board',
  'causal-jepa-reproduction': 'cloud',
  'agentic-structure-from-motion': 'crossing',
  'gemma-le-vla-policy': 'contact',
  'pcos-edge-agent': 'signal',
  'b3tt3r-3d-reconstruction': 'street',
  'multiview-diffusion-3d': 'shrine',
  'lgm-3d-model-generation': 'paint',
  'jax-diffusers-sprint': 'archive',
  'pothole-detection-arxiv': 'glitch',
  'physics-informed-neural-networks': 'reeds',
  'deep-rl-and-hugging-face': 'offline',
  'aws-ai-ml-scholar': 'torii',
  'hopfield-networks-and-tsp': 'wires',
  'h-cgqe-conditional-gqe': 'isoline',
  'quantum-error-correction': 'tiles',
  'quantum-continuous-thought-machines': 'hall',
  'yquantum-2025-yale': 'savanna',
  'bradford-quantum-hackathon-2025': 'canal',
  'quantum-buddies': 'palms',
};
