/**
 * The lines of work. The home page shows the title and the line; Research shows
 * the question, the longer account and the projects. Add an entry here and both
 * pages have it. `now` and `earlier` hold project slugs.
 */
export const DIRECTIONS = [
  {
    title: 'World models and robot policies',
    opticalPlate: '/assets/optical/rays.webp',
    line: 'Whether a model that imagines the future picks the right action, and what a robot policy is doing inside while it runs.',
    question: 'When a model imagines the result of every action, does it choose the one that works?',
    detail:
      'A world model predicts what each action would lead to, and a planner chooses from those predictions. I re-run published claims about these models, I build tools for looking inside a policy as it acts, and I write about how the pieces of a robot fit together, from motor control to language models.',
    now: ['xraybot'],
    earlier: ['causal-jepa-reproduction', 'gemma-le-vla-policy'],
  },
  {
    title: 'Learning from surgical video',
    opticalPlate: '/assets/optical/folds.webp',
    line: 'What a model can learn about a procedure when few of its frames are labelled.',
    question: 'How much of a procedure can a model learn without being told what it is looking at?',
    detail:
      'Expert labels are expensive, and the line between two phases of an operation is partly a convention. I work on features learnt from unlabelled video, on predicting what comes next, and on keeping track of instruments that leave the view and return.',
    now: ['aims-surgical-phase-detection', 'got-jepa-surgical-tool-tracking'],
    earlier: ['msc-thesis-surgical-video-prediction'],
  },
  {
    title: 'Simulation, graphics and GPU code',
    opticalPlate: '/assets/optical/tiles.webp',
    line: 'Learned simulators, scenes rebuilt from a few photographs, and what a GPU really does with its time.',
    question: 'What does a computation cost on real hardware, and where does a learned one go wrong?',
    detail:
      'This is the side of the work closest to games: simulated cloth, reconstructed buildings, and kernels measured down to the instruction. The interest is practical. Large models, simulators and robots are all limited by memory, bandwidth and precision before they are limited by ideas.',
    now: ['warpphysics', 'cuda-blackwell-labs', 'agentic-structure-from-motion'],
    earlier: ['dalton-mills-vr-reconstruction'],
  },
];

/** Earlier work that still counts, shown after the lines of work and apart from them. */
export const FOUNDATION = {
  title: 'Earlier work: quantum algorithms',
  line: 'Earlier, I worked on quantum algorithms: circuits for chemistry, error correction, and simulators to test them on.',
  detail:
    'With Quantum Buddies I trained models that propose circuits for molecules, and on my own I wrote simulators and studied error-correcting codes. Most of it ran in simulation, on small systems.',
  projects: [
    'h-cgqe-conditional-gqe',
    'quantum-error-correction',
    'quantumforge',
    'quantum-continuous-thought-machines',
    'yquantum-2025-yale',
  ],
};
