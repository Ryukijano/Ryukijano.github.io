/**
 * Projects with a long write-up in this folder (<slug>.md), in the order the
 * Writing page lists them. The rest have a paragraph or two in short/<slug>.md.
 * tests/articles.test.js keeps this in step with the files.
 */
export const ARTICLES = [
  'xraybot',
  'aims-surgical-phase-detection',
  'warpphysics',
  'branchrt',
  'cuda-blackwell-labs',
  'h-cgqe-conditional-gqe',
  'agentic-structure-from-motion',
  'quantumforge',
  'bradford-quantum-hackathon-2025',
  'dalton-mills-vr-reconstruction',
];

/**
 * Notes with their text in notes/<slug>.md, keyed by note slug rather than
 * project slug. A folder of their own, so a note can never be read as a case
 * study; src/data/notes.js has each note's title, date and scope line.
 */
export const NOTE_ARTICLES = ['beige-pc'];
