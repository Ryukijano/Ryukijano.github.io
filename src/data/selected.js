/**
 * The projects on the home page, chosen for what they show about the work now.
 * The first is drawn large, so an odd number fills the grid. Each opens with
 * what was asked and what came of it. Whose work it was and where to check come
 * from the project itself (`role` and `links` in portfolio.js). The number and the
 * line beside it, which says what that number is and is not, repeat what the case study
 * states, and the picture is one of its figures: the first, unless `figure` says which.
 */
export const SELECTED = [
  {
    slug: 'xraybot',
    title: 'Xraybot: see inside a robot policy while it runs',
    number: '9.4 billion',
    scope: 'parameters in the largest policy it has opened up so far, Amazon’s Ora; the default demo needs only a CPU',
    text: 'A policy is the network that decides what a robot does next, and a success rate does not say what it saw before it dropped the cube. This open-source tool runs one in a simulator and keeps what it saw, what it did and which parts of it responded.',
  },
  {
    slug: 'aims-surgical-phase-detection',
    title: 'Recognising the phases of an operation',
    number: '89.5%',
    scope: 'accuracy on patient video of one procedure, as reported in the paper',
    text: 'How much can a model learn about a procedure before anyone labels a frame? This one starts from unlabelled endoscopy, because expert labels are scarce. The paper is at IEEE ISBI 2026.',
  },
  {
    slug: 'bradford-quantum-hackathon-2025',
    title: 'A quantum Transformer let loose on DNA',
    number: '52.2%',
    scope: 'on the test set, against 50% for guessing and 99.99% on its training data; the sequences were generated, not read from a genome',
    text: 'Quixer puts every word in its window into one superposition instead of an attention matrix. We asked it to find the switch that turns a gene on, then worked out why it could not: the signal lay outside the short window a simulated quantum model can afford.',
  },
  {
    slug: 'causal-jepa-reproduction',
    title: 'Checking a world-model paper',
    number: '49.3%',
    scope: 'of Push-T plans worked with the authors’ own checkpoint, where the paper reports 88.7%; my setup may differ from theirs',
    text: 'Four of the Causal-JEPA paper’s claims, run again in public. The theory held up. The headline gains did not reproduce.',
  },
  {
    slug: 'h-cgqe-conditional-gqe',
    title: 'A Transformer that writes quantum circuits',
    number: '0.15 mHa',
    scope: 'from exact on H₂ at its usual bond length; on larger molecules the circuits do not reliably beat where they start',
    text: 'Choosing a circuit for a molecule is a design problem, so we had a model read the molecule and write one. It works end to end, and stops working as soon as the molecule gets interesting.',
  },
  {
    slug: 'warpphysics',
    title: 'Teaching a network to step cloth',
    number: '1 mm',
    scope: 'error after one frame; about 80 mm after 32, once the network has to live with its own output',
    text: 'A learned physics step is easy to make accurate and hard to keep stable. I used the original solver as a referee to find out where the error comes from.',
  },
  {
    slug: 'branchrt',
    title: 'One past, many imagined futures',
    number: '2.3×',
    scope: 'faster on a synthetic rollout, from fixing the Python before writing a kernel; not yet run with a real robot model',
    text: 'A robot that plans by imagining needs hundreds of futures, and they all begin with the same memory. BranchRT lets them share it, and races its CUDA kernels against PyTorch’s own compiler. The compiler won one.',
  },
];

/** Worth a line each under those, without a picture. */
export const ALSO = [
  {
    slug: 'dalton-mills-vr-reconstruction',
    title: 'A burnt mill, rebuilt in VR',
    text: 'Dalton Mills in Keighley was gutted by fire in 2022. We rebuilt it for the Science Museum Group’s Congruence Engine, from a 3D model made with ten photographs. I built the pipeline that finds shape from so few.',
  },
  {
    slug: 'yquantum-2025-yale',
    title: 'A general version of Shor’s algorithm',
    text: 'First prize among the virtual participants in the Quantum Rings challenge at YQuantum 2025, with Alisa Petrusinskaia.',
  },
  {
    slug: 'city-of-london-quantum-hackathon',
    title: 'A quantum walk through a market',
    text: 'One of four finalists in the Lord Mayor’s Quantum Hackathon in the City of London.',
  },
];
