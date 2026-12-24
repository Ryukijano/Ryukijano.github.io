/**
 * The five projects on the home page. Each opens with one number, and the line
 * under it says what that number is and is not. Both repeat what the case
 * study states; the figure is the case study's first, held at one frame.
 */
export const SELECTED = [
  {
    slug: 'aims-surgical-phase-detection',
    still: '/assets/media/esd-comparison-home.webp',
    title: 'Which phase of the operation is this?',
    number: '89.5%',
    scope: 'accuracy on the paper’s patient test set, for one procedure',
    text: 'I trained a self-supervised model to tell from endoscopic video, where labels are scarce and the boundaries are not always clean. It became my first-author paper at IEEE ISBI 2026.',
  },
  {
    slug: 'h-cgqe-conditional-gqe',
    still: '/assets/media/h-cgqe-gic2026-home.webp',
    title: 'A Transformer that writes quantum circuits',
    number: '0.63 mHa',
    scope: 'from exact on one 8-qubit methyl-iodide test; the starting state is already within 1.04',
    text: 'It reads a molecule’s Hamiltonian and proposes the circuit. Our own ablation showed where it fails too.',
  },
  {
    slug: 'cuda-blackwell-labs',
    still: '/assets/media/cuda-blackwell-bandwidth.webp',
    title: 'Twenty-two CUDA labs on one desktop',
    number: '980 GB/s',
    scope: 'reads inside the L2 cache; about 200 GB/s once the data outgrows it',
    text: 'From a memory probe to hand-written FP4 tensor-core instructions, on a DGX Spark.',
  },
  {
    slug: 'msc-thesis-surgical-video-prediction',
    still: '/assets/media/fetvae-prediction-home.webp',
    title: 'Guessing the next frames of surgery',
    number: '+2.36 dB',
    scope: 'PSNR over the baselines I chose, on the JIGSAWS test set',
    text: 'My MSc thesis: a VAE and a Transformer that predict a surgical clip at 22 frames a second.',
  },
  {
    slug: 'dalton-mills-vr-reconstruction',
    still: '/assets/media/dalton-mills-home.webp',
    title: 'A burnt mill, rebuilt in VR',
    number: '10 photos',
    scope: 'were all we had to work from; no scan from before the fire exists',
    text: 'Dalton Mills in Keighley was destroyed by fire in 2022. We rebuilt it in Unreal Engine 5 with the Science Museum Group.',
  },
];
