/**
 * The twenty prints that move, and what each one adds to its loop.
 *
 * Nineteen play the animation supplied for them, rebuilt at the size of the
 * still by scripts/make-loops.py. What stands here is laid over that, where the
 * loop leaves water or leaves at rest. The shore came without one.
 * Decoration, never evidence: a print is not captioned as a result and is not
 * tied to the project it sits beside. scripts/make-prints.mjs cuts the stills
 * and motion masks from redesign/source-images; src/lib/ink.js draws them.
 *
 *   flow    direction the masked water, cloud or paint travels, in widths
 *   twinkle cells across the picture that breathe independently
 *   loop    false where there is no animation to play
 *   focus   vertical centre kept when the picture is cropped to a strip
 */
export const PRINTS = {
  cove: { w: 563, h: 1000, focus: 0.62 },
  pine: { w: 563, h: 1000, focus: 0.66 },
  shrine: { w: 427, h: 640, focus: 0.6 },
  cloud: { w: 736, h: 736, focus: 0.42 },
  isoline: { w: 563, h: 1000, twinkle: 60, focus: 0.62 },
  savanna: { w: 735, h: 554, focus: 0.72 },
  blossom: { w: 736, h: 997, twinkle: 50, focus: 0.5 },
  dusk: { w: 563, h: 450, flow: [0.03, 0], focus: 0.66 },
  palms: { w: 563, h: 1000, focus: 0.66 },
  canopy: { w: 736, h: 981, focus: 0.4 },
  wires: { w: 667, h: 1000, focus: 0.34 },
  ridges: { w: 563, h: 1000, flow: [0, 0.016], focus: 0.6 },
  orbit: { w: 500, h: 1000, flow: [0.07, 0], twinkle: 70, focus: 0.72 },
  rail: { w: 736, h: 920, flow: [0.05, 0], twinkle: 24, focus: 0.36 },
  signal: { w: 563, h: 1000, twinkle: 12, focus: 0.18 },
  contact: { w: 448, h: 1000, flow: [0.02, -0.01], focus: 0.38 },
  frames: { w: 736, h: 736, focus: 0.45 },
  paint: { w: 667, h: 1000, flow: [0, 0.022], focus: 0.42 },
  garden: { w: 667, h: 1000, flow: [0.02, 0.004], focus: 0.72 },
  shore: { w: 631, h: 831, flow: [0.01, 0.026], twinkle: 60, focus: 0.3, loop: false },
};

export const printSrc = (id) => `/assets/prints/${id}.webp`;
export const loopSrc = (id, type) => `/assets/prints/${id}.${type}`;
export const maskSrc = (id) => `/assets/prints/${id}-motion.png`;

/** The light and dark stocks each open on their own print. */
export const HERO = { light: 'cove', dark: 'pine' };
export const HERO_ALT = {
  light: 'A woodblock print of a rocky cove: low cloud over a blue headland, surf running up to a beached boat.',
  dark: 'A print of an armoured figure resting under a pine by the sea at night, below a red moon.',
};

/** One print per year on the work page, handed over as the year scrolls in. */
export const YEAR_PRINTS = {
  2026: 'orbit',
  2025: 'blossom',
  2024: 'shrine',
  2023: 'palms',
  2022: 'canopy',
  undated: 'paint',
};

/** The strip that closes a case study. The order is arbitrary by design. */
const STRIPS = Object.keys(PRINTS);
export const stripFor = (index) => STRIPS[(index * 7 + 5) % STRIPS.length];
