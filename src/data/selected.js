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
    scope: 'parameters in Ora, Amazon’s policy and the largest I’ve opened up so far. The default demo only needs a CPU.',
    text: 'A policy is the network that decides what a robot does next. When it drops the cube, a success rate won’t tell you what it was looking at. Xraybot is an open-source tool that runs a policy in a simulator and records the camera frames, the actions and the activity inside the network at every step.',
  },
  {
    slug: 'aims-surgical-phase-detection',
    title: 'Recognising the phases of an operation',
    number: '89.5%',
    scope: 'accuracy on patient video of one procedure, as reported in the paper',
    text: 'This is my paper at IEEE ISBI 2026. The model watches an endoscopic operation and says which phase it’s in. Expert labels are scarce, so it learns from unlabelled video first.',
  },
  {
    slug: 'bradford-quantum-hackathon-2025',
    title: 'Training a quantum Transformer on DNA',
    number: '52.2%',
    scope: 'on the test set, where guessing gets 50%, and 99.99% on its training data. The DNA was randomly generated.',
    text: 'Quixer is a Transformer that uses a quantum superposition where the usual kind has an attention matrix. We trained it to spot promoters, the stretches of DNA that switch genes on. It memorised its training set, and we worked out why: the pattern to find was usually outside the short window we could afford to simulate.',
  },
  {
    slug: 'causal-jepa-reproduction',
    title: 'Reproducing a world-model paper',
    number: '49.3%',
    scope: 'of Push-T plans worked with the authors’ own checkpoint. The paper reports 88.7%, and my setup may differ from theirs.',
    text: 'I re-ran four claims from the Causal-JEPA paper and logged every run in public. The theorem held up on synthetic data. The headline gains didn’t reproduce.',
  },
  {
    slug: 'h-cgqe-conditional-gqe',
    title: 'A Transformer that writes quantum circuits',
    number: '0.15 mHa',
    scope: 'from the exact energy of H₂ at its usual bond length, in simulation. On larger molecules it doesn’t reliably beat its starting point yet.',
    text: 'To work out a molecule’s energy on a quantum computer, you first have to choose a circuit. Our model reads the molecule and writes the circuit, one operator at a time. We simulated its circuits on GPUs and ran a few on real quantum hardware.',
  },
  {
    slug: 'warpphysics',
    title: 'Teaching a neural network to simulate cloth',
    number: '1 mm',
    scope: 'error after one frame. After 32 frames, about half a second, it’s about 80 mm.',
    text: 'I trained networks to predict how a cloth moves, one frame at a time. Each step starts from the network’s last answer, mistakes included. I used the original solver to check every step and find where the error builds up.',
  },
  {
    slug: 'branchrt',
    title: 'BranchRT: sharing memory between imagined futures',
    number: '2.3×',
    scope: 'faster on a synthetic rollout, just from fixing the Python before I wrote a kernel. No real robot model has run on it yet.',
    text: 'A robot that plans with a world model imagines hundreds of futures, and they all start from the same past. BranchRT is my attempt to let them share one copy of it. I raced its CUDA kernels against PyTorch’s compiler: two small wins, a draw and a loss.',
  },
];

/** Worth a line each under those, without a picture. */
export const ALSO = [
  {
    slug: 'dalton-mills-vr-reconstruction',
    title: 'Rebuilding a burnt mill in VR',
    text: 'Dalton Mills in Keighley was gutted by fire in 2022. We rebuilt it for the Science Museum Group’s Congruence Engine, with a 3D model made from ten photographs. I built the pipeline that gets 3D shape from so few pictures.',
  },
  {
    slug: 'yquantum-2025-yale',
    title: 'A general version of Shor’s algorithm',
    text: 'Written with Alisa Petrusinskaia at YQuantum 2025. It won first prize among the virtual participants in the Quantum Rings challenge.',
  },
  {
    slug: 'city-of-london-quantum-hackathon',
    title: 'Simulating a market with a quantum walk',
    text: 'Quantum Buddies was one of four finalists in the Lord Mayor’s Quantum Hackathon in the City of London.',
  },
];
