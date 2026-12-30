/**
 * The lines of work. The home page shows the title and the line; Research shows
 * the question and the longer account too, and those live in `questions.js`,
 * which only Research loads, so that their prose stays out of the first
 * download. Add an entry in both files. `now` and `earlier` hold project slugs.
 */
export const DIRECTIONS = [
  {
    title: 'World models and robot policies',
    line: 'Whether a model that imagines the future picks the right action, and what a robot policy is doing inside while it runs.',
    now: ['xraybot'],
    earlier: ['causal-jepa-reproduction', 'gemma-le-vla-policy'],
  },
  {
    title: 'Learning from surgical video',
    line: 'What a model can learn about a procedure when few of its frames are labelled.',
    now: ['aims-surgical-phase-detection', 'got-jepa-surgical-tool-tracking'],
    earlier: ['msc-thesis-surgical-video-prediction'],
  },
  {
    title: 'Simulation, graphics and GPU code',
    line: 'Learned simulators, scenes rebuilt from a few photographs, and what a GPU really does with its time.',
    now: ['warpphysics', 'branchrt', 'agentic-structure-from-motion'],
    earlier: ['cuda-blackwell-labs', 'dalton-mills-vr-reconstruction'],
  },
  {
    title: 'Quantum computing',
    line: 'Circuits for chemistry, codes that survive noise, and quantum machine learning held to the same standard as the classical kind.',
    now: ['h-cgqe-conditional-gqe', 'quantumforge', 'quantum-error-correction'],
    earlier: ['bradford-quantum-hackathon-2025', 'quantum-continuous-thought-machines', 'yquantum-2025-yale'],
  },
];
