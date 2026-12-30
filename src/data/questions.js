/**
 * What each line of work in `directions.js` is really asking, and the longer
 * account of it. Only the Research page reads this, which keeps several
 * paragraphs of prose out of the home page's download. Keyed by the title in
 * `directions.js`; tests/link-health.test.js keeps the two in step.
 */
export const QUESTIONS = {
  'World models and robot policies': {
    question: 'When a model imagines the result of every action, does it choose the one that works?',
    detail:
      'A world model predicts what each action would lead to, and a planner chooses from those predictions. I re-run published claims about these models, I build tools for looking inside a policy as it acts, and I write about how the pieces of a robot fit together, from motor control to language models.',
  },
  'Learning from surgical video': {
    question: 'How much of a procedure can a model learn without being told what it is looking at?',
    detail:
      'Expert labels are expensive, and the line between two phases of an operation is partly a convention. I work on features learnt from unlabelled video, on predicting what comes next, and on keeping track of instruments that leave the view and return.',
  },
  'Simulation, graphics and GPU code': {
    question: 'What does a computation cost on real hardware, and where does a learned one go wrong?',
    detail:
      'This is the side of the work closest to games: simulated cloth, reconstructed buildings, and kernels measured down to the instruction. The interest is practical. Large models, simulators and robots are all limited by memory, bandwidth and precision before they are limited by ideas.',
  },
  'Quantum computing': {
    question: 'Which of the things we hope a quantum computer will do can be shown, today, on a machine that does not exist yet?',
    detail:
      'Nearly all of this runs in simulation, because the hardware is still being built, which makes honesty the hard part: a simulated quantum model can look impressive and be measuring nothing. I train models that propose circuits for molecules, write simulators fast enough to check them, build error-correcting codes and their decoders, and take quantum machine learning to real data, where it usually loses to a classical baseline and the question worth asking is why.',
  },
};
