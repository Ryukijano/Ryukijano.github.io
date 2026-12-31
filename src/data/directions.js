/**
 * The lines of work. The home page shows the title and the line; Research shows
 * the question and the longer account too, and those live in `questions.js`,
 * which only Research loads, so that their prose stays out of the first
 * download. Add an entry in both files. `now` and `earlier` hold project slugs.
 */
export const DIRECTIONS = [
  {
    title: 'World models and robot policies',
    line: 'Testing whether a model that predicts the future picks good actions, and building tools to see inside a robot policy while it runs.',
    now: ['xraybot'],
    earlier: ['causal-jepa-reproduction', 'gemma-le-vla-policy'],
  },
  {
    title: 'Learning from surgical video',
    line: 'Training models to follow an operation from its video, and finding out how much they can learn before anyone labels it.',
    now: ['aims-surgical-phase-detection', 'got-jepa-surgical-tool-tracking'],
    earlier: ['msc-thesis-surgical-video-prediction'],
  },
  {
    title: 'Simulation, graphics and GPU code',
    line: 'Neural networks that simulate cloth, 3D scenes rebuilt from a few photographs, and CUDA kernels timed on real hardware.',
    now: ['warpphysics', 'branchrt', 'agentic-structure-from-motion'],
    earlier: ['cuda-blackwell-labs', 'dalton-mills-vr-reconstruction'],
  },
  {
    title: 'Quantum computing',
    line: 'Circuits for chemistry, error-correcting codes, a simulator in Rust, and quantum machine learning tested against classical baselines.',
    now: ['h-cgqe-conditional-gqe', 'quantumforge', 'quantum-error-correction'],
    earlier: ['bradford-quantum-hackathon-2025', 'quantum-continuous-thought-machines', 'yquantum-2025-yale'],
  },
];
