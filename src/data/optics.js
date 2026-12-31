/**
 * The words that go with each optic: what it is called, what it shows to someone
 * who cannot see it, what it may claim, and the rule the reader can move. The
 * programs are in src/optics, under the same names, and so are the stills
 * (scripts/make-optics.mjs). `reads` is what each one measures at its still.
 *
 * In an optic no blur, brightness or colour is there for the mood. Each is a
 * quantity, worked out from the thing shown. The page says what it shows and what
 * it is not, never how it was made.
 */
const memory = (log) => (log < 10 ? `${2 ** log} MB` : `${2 ** (log - 10)} GB`);

export const OPTICS = {
  cloth: {
    alt: 'A patterned cloth hangs in a wind, on black. Along its folds and hem the pattern has split into orange, blue and moss, where three copies of it no longer lie together.',
    caption: 'Two of the three copies land slightly off at every step, and each carries on from where it landed.',
    scope: 'This is a cloth solver, with no neural network in it.',
    rule: { label: 'Error in each step', min: 0, max: 2, step: 0.1, start: 1, say: (v) => `${v.toFixed(1)} mm` },
    reads: 'Step 32: the other two are 29 mm off, on average',
  },
  corridor: {
    alt: 'A corridor of square gates of light, standing in black water. The first two blaze warm white. Behind them it drops at once to a dim blue, with one thin red gate among them.',
    caption: 'Each gate stands for more data than the last, and the brighter it is, the faster a DGX Spark copied that much. Past 8 MB the speed drops. The red gate marks the 273 GB/s the memory is rated for.',
    scope: 'My own readings on one DGX Spark. The thin gates lie between readings.',
    rule: { label: 'Data to copy', min: 2, max: 12, step: 1, start: 3, say: memory },
    reads: '8 MB: 1,219 GB/s, the fastest reading',
  },
  mill: {
    alt: 'A mill at night, made of points of light. Its long front is crisp, with some windows lit. At both ends the points are drawn out into streaks, and the roof and far gable are a soft blue haze.',
    caption: 'A point seen in one photograph is a streak, because its distance is unknown. Seen in two or more, it closes to a dot. Anything no photograph shows stays a blue haze.',
    scope: 'An illustration, not a survey of Dalton Mills.',
    rule: { label: 'Photographs', min: 0, max: 10, step: 1, start: 6, say: String },
    reads: '6 photographs, and 39% of the points are fixed to within 5 cm',
  },
  water: {
    alt: 'Three prints stand at the far edge of a black pool: a corridor of red gates, a moon behind blossom, and a tower on a green hill. Under each is its reflection, whole at the edge and broken into rings nearer to us.',
    rule: { label: 'Wind', min: 0, max: 10, step: 1, start: 3, say: String },
    act: 'Other prints',
    reads: 'The water leans 4.5° at its steepest',
  },
};

export const opticSrc = (id) => `/assets/optics/${id}.webp`;

/** The projects whose write-up has one. */
export const OPTIC_FOR = {
  warpphysics: 'cloth',
  'cuda-blackwell-labs': 'corridor',
  'dalton-mills-vr-reconstruction': 'mill',
};
