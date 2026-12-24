/**
 * The five projects on the home page. Each opens with one number, and the line
 * under it says what that number is and is not. Both repeat what the case
 * study states, and the picture is one of its figures, held still: the first,
 * unless `figure` says which.
 */
export const SELECTED = [
  {
    slug: 'aims-surgical-phase-detection',
    still: '/assets/media/esd-comparison-poster.webp',
    title: 'Which phase of the operation is this?',
    number: '89.5%',
    scope: 'accuracy on the paper’s patient test set, for one procedure',
    text: 'I trained a self-supervised model to answer that from endoscopic video, where expert labels are scarce. It became my first-author paper at IEEE ISBI 2026.',
  },
  {
    slug: 'h-cgqe-conditional-gqe',
    still: '/assets/media/h-cgqe-gic2026-home.webp',
    title: 'A Transformer that writes quantum circuits',
    number: '0.15 mHa',
    scope: 'from exact on H₂; on larger molecules it has not yet beaten its starting point',
    text: 'It reads a molecule’s Hamiltonian and proposes a circuit for its ground state. The write-up covers where that works, why it stops there, and a best result that turned out to be a rounding error.',
  },
  {
    slug: 'cuda-blackwell-labs',
    still: '/assets/media/cuda-blackwell-home.webp',
    figure: 2,
    title: 'Twenty-two CUDA labs on one desktop',
    number: '980 GB/s',
    scope: 'reads inside the L2 cache; about 200 GB/s once the data outgrows it',
    text: 'What a DGX Spark can really do, one question at a time, from its memory system down to an FP4 instruction written by hand.',
  },
  {
    slug: 'msc-thesis-surgical-video-prediction',
    still: '/assets/media/fetvae-prediction-home.webp',
    title: 'Guessing the next frames of surgery',
    number: '+2.36 dB',
    scope: 'PSNR over the baselines I chose, on the JIGSAWS test set',
    text: 'My MSc thesis. A VAE shrinks each frame, a Transformer guesses what follows, and it runs at 22 frames a second.',
  },
  {
    slug: 'dalton-mills-vr-reconstruction',
    still: '/assets/media/dalton-mills-home.webp',
    title: 'A burnt mill, rebuilt in VR',
    number: '10 photos',
    scope: 'were all we had to work from; no scan from before the fire exists',
    text: 'Dalton Mills in Keighley was gutted by fire in 2022. We rebuilt it in Unreal Engine 5, with the Science Museum Group, so that you can move around inside it again.',
  },
];
