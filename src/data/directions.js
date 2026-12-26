/**
 * The lines of work. The home page shows the title and the line; Research shows
 * the question, the longer account and the projects. Add an entry here and both
 * pages have it. `now` and `earlier` hold project slugs.
 */
export const DIRECTIONS = [
  {
    title: 'World models and robot policies',
    line: 'Whether a model that imagines the future picks the right action, and what a robot policy is doing inside while it runs.',
    question: 'When a model imagines the result of every action, does it choose the one that works?',
    detail:
      'A world model can predict well and still plan badly, because planning needs the options in the right order. I measure that order directly. I also build tools for looking inside a policy as it acts, and I write about how the pieces of a robot fit together, from motor control to language models.',
    now: ['xraybot', 'world-model-action-ranking'],
    earlier: ['causal-jepa-reproduction', 'gemma-le-vla-policy'],
  },
  {
    title: 'Learning from surgical video',
    line: 'What a model can learn about a procedure when few of its frames are labelled.',
    question: 'How much of a procedure can a model learn without being told what it is looking at?',
    detail:
      'Expert labels are expensive, and the line between two phases of an operation is partly a convention. I work on features learnt from unlabelled video, on predicting what comes next, and on keeping track of instruments that leave the view and return.',
    now: ['aims-surgical-phase-detection', 'got-jepa-surgical-tool-tracking'],
    earlier: ['msc-thesis-surgical-video-prediction'],
  },
  {
    title: 'Simulation, graphics and GPU code',
    line: 'Learned simulators, scenes rebuilt from a few photographs, and what a GPU really does with its time.',
    question: 'What does a computation cost on real hardware, and where does a learned one go wrong?',
    detail:
      'This is the side of the work closest to games: simulated cloth, reconstructed buildings, and kernels measured down to the instruction. The interest is practical. Large models, simulators and robots are all limited by memory, bandwidth and precision before they are limited by ideas.',
    now: ['warpphysics', 'cuda-blackwell-labs', 'agentic-structure-from-motion'],
    earlier: ['dalton-mills-vr-reconstruction'],
  },
  {
    title: 'Quantum algorithms',
    line: 'Circuits for chemistry, error correction, and simulators to test them on.',
    question: 'Can a model design a quantum circuit worth running?',
    detail:
      'A second line of work, and a subject I like for its own sake. With Quantum Buddies I train models that propose circuits for molecules. On my own I write simulators and study error-correcting codes. Most of it runs in simulation, on small systems; a few circuits have run on real machines.',
    now: ['h-cgqe-conditional-gqe', 'quantum-error-correction'],
    earlier: ['quantumforge', 'quantum-continuous-thought-machines'],
  },
];
