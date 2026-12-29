/** The Kanagawa plate, on the home page beside the story. */
export const PLATE_ASPECT = [3923, 2160];
const PLATE_SIZES = '(min-width: 900px) 60vw, 100vw';

export const PLATE = {
  src: '/assets/images/kanagawa-plate-1200.jpg',
  width: 1200,
  height: 661,
  sources: [
    {
      type: 'image/avif',
      srcSet:
        '/assets/images/kanagawa-plate-800.avif 800w, ' +
        '/assets/images/kanagawa-plate-1000.avif 1000w, ' +
        '/assets/images/kanagawa-plate-1200.avif 1200w, ' +
        '/assets/images/kanagawa-plate-1800.avif 1800w, ' +
        '/assets/images/kanagawa-plate-2000.avif 2000w, ' +
        '/assets/images/kanagawa-plate-2600.avif 2600w',
      sizes: PLATE_SIZES,
    },
    {
      type: 'image/webp',
      srcSet:
        '/assets/images/kanagawa-plate-1200.webp 1200w, ' +
        '/assets/images/kanagawa-plate-1800.webp 1800w',
      sizes: PLATE_SIZES,
    },
  ],
  /** The rolling sea: .webm, .mp4 and -small.webp, from scripts/make-wave.py. */
  loop: '/assets/images/kanagawa-loop',
  /** The plan `src/lib/press.js` builds it from, and what it does on the way. */
  plan: '/assets/images/kanagawa-build.webp',
  build: {
    seconds: 14,
    still: 14,
    beats: [
      { at: 0, say: 'The key block prints the outlines first.' },
      { at: 1.6, say: 'Then one block for each colour, pale before dark, lined up on a corner mark.' },
      { at: 5.2, say: 'The last block is black, and the pixels light on it: red, green, then blue.' },
      { at: 9.3, say: 'The wireframe is traced: first the outlines, then the net between them.' },
      { at: 10.8, say: 'Its cells fill in behind the lines, and the red lettering goes on last.' },
      { at: 13.4, say: 'One wave, three ways: a woodblock print, RGB pixels and a wireframe.' },
    ],
  },
  alt: 'Kanagawa plate in three states, left to right: the painted wave, its RGB encoding, a neon wireframe.',
  caption: 'After Hokusai’s Under the Wave off Kanagawa.',
};
