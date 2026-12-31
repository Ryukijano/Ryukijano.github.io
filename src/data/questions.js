/**
 * What each line of work in `directions.js` is really asking, and the longer
 * account of it. Only the Research page reads this, which keeps several
 * paragraphs of prose out of the home page's download. Keyed by the title in
 * `directions.js`; tests/link-health.test.js keeps the two in step.
 */
export const QUESTIONS = {
  'World models and robot policies': {
    question: 'When a model imagines what each action will do, does it pick one that works?',
    detail:
      'A world model predicts what each action would lead to, and a planner picks from those predictions. I re-run published claims about these models and build tools for looking inside a policy while it acts. I also write about how the parts of a robot fit together, from motor control to language models.',
  },
  'Learning from surgical video': {
    question: 'How much can a model learn from surgical video before anyone labels it?',
    detail:
      'Expert labels are expensive, and where one phase of an operation ends and the next begins is partly a convention. I work on learning features from unlabelled video, predicting what comes next, and keeping track of instruments that leave the view and come back.',
  },
  'Simulation, graphics and GPU code': {
    question: 'What does a computation really cost on a GPU, and where does a learned simulator go wrong?',
    detail:
      'This is the part of my work closest to games: simulated cloth, reconstructed buildings, and kernels measured down to the instruction. It’s practical too, because large models, simulators and robots are all limited by memory, bandwidth and precision.',
  },
  'Quantum computing': {
    question: 'What can we find out about quantum computers now, while most of the work still has to be simulated?',
    detail:
      'I’ve worked on a model that proposes circuits for molecules, written a simulator in Rust, and built a workbench for error-correcting codes and their decoders. Nearly all of it runs in simulation, because the hardware is still being built. I also test quantum machine learning against classical baselines. The baseline usually wins, and I want to know why.',
  },
};
