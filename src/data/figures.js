import { drawing } from './drawings.js';

/**
 * The /figures gallery: six case-study figures, pinned rather than hung, plus
 * three redrawn studies. Each case-study card keeps its caption and scope line
 * word for word and points back to its case study; the studies are drawing
 * exercises after pinned references, not results.
 */

/** [project slug, 1-based figure number]. */
export const GALLERY_CASE_STUDIES = [
  ['physics-informed-neural-networks', 1],
  ['aims-surgical-phase-detection', 1],
  ['quantum-error-correction', 1],
  ['hopfield-networks-and-tsp', 1],
  ['pothole-detection-arxiv', 1],
  ['iquhack-2026-nvidia-labs', 1],
];

export const GALLERY_STUDIES = ['study-spiral', 'study-wave', 'study-tree'].map(drawing);
