/**
 * The projects on the home page, chosen for what they show about the work now.
 * The first is drawn large, so an odd number fills the grid. Each opens with
 * one number, and the line under it says what that number is and is not. Both
 * repeat what the case study states, and the picture is one of its figures:
 * the first, unless `figure` says which.
 */
export const SELECTED = [
  {
    slug: 'xraybot',
    title: 'Xraybot: see inside a robot policy while it runs',
    number: '9.4 billion',
    scope: 'parameters in the largest policy it has opened up so far, Amazon’s Ora; the default demo needs only a CPU',
    text: 'Open-source software that runs a robot policy, the network that decides what the robot does next, in a simulator. It shows what the policy saw, what it did and which parts of it responded.',
  },
  {
    slug: 'aims-surgical-phase-detection',
    title: 'Recognising the phases of an operation',
    number: '89.5%',
    scope: 'accuracy on patient video of one procedure, as reported in the paper',
    text: 'A self-supervised model that learns from unlabelled endoscopy first, because expert labels are scarce. My first-author paper at IEEE ISBI 2026.',
  },
  {
    slug: 'world-model-action-ranking',
    title: 'Do bigger world models choose better actions?',
    number: '300M–1B',
    scope: 'parameters is where ranking stops improving, on one simulated task, while prediction keeps improving up to 8B',
    text: 'Planning with a world model needs the candidate actions in the right order. I measured that order for eight released models, against what a simulator says really happens.',
  },
  {
    slug: 'h-cgqe-conditional-gqe',
    title: 'A Transformer that writes quantum circuits',
    number: '0.15 mHa',
    scope: 'from exact on H₂, where 1.6 is the usual target; on larger molecules it does not yet reliably beat its starting point',
    text: 'It reads a molecule’s Hamiltonian and proposes a circuit for its ground state. Built with Quantum Buddies for the 2026 Global Industry Challenge.',
  },
  {
    slug: 'cuda-blackwell-labs',
    figure: 2,
    title: 'Twenty-two CUDA labs on one desktop',
    number: '980 GB/s',
    scope: 'copied inside the L2 cache, reads and writes counted together; about 200 GB/s once the data outgrows it',
    text: 'What a DGX Spark can really do, measured from its memory system up to a single FP4 instruction in raw PTX.',
  },
  {
    slug: 'warpphysics',
    title: 'Teaching a network to step cloth',
    number: '1 mm',
    scope: 'error after one frame; about 80 mm after 32, once the network has to live with its own output',
    text: 'A learned physics step is easy to make accurate and hard to keep stable. I used the original solver as a referee to find out where the error comes from.',
  },
  {
    slug: 'dalton-mills-vr-reconstruction',
    title: 'A burnt mill, rebuilt in VR',
    number: '10 photos',
    scope: 'were what the 3D model was made from; it can be no more faithful than they are',
    text: 'Dalton Mills in Keighley was gutted by fire in 2022. With HELIX at Leeds and the Science Museum Group’s Congruence Engine, we rebuilt it in Unreal Engine so that people can move around inside it again.',
  },
];
