/** The drawing on the Tools page whose program the reader can rewrite. */
export const EXAMPLE = {
  scene: 'sunrise',
  name: 'Sunrise',
  alt: 'A large red sun standing half out of a sea drawn as rows of wavy lines.',
};

/**
 * Other people's software, with what it takes to run.
 * These are not projects. A row names the author in `scope`.
 */
export const TOOLS = [
  {
    name: 'Remotion',
    href: 'https://www.remotion.dev',
    what: 'Makes video from React components: each frame is a page, photographed. The films of the drawings on this site are rendered with it.',
    needs: ['Node', 'a headless Chrome'],
    scope: 'Remotion’s own work, not mine. It is free for individuals and small companies, and larger ones need a licence.',
  },
  {
    name: 'fframes',
    href: 'https://github.com/dmtrKovalenko/fframes',
    what: 'Makes video from Rust code: every frame is an SVG scene, rendered on the GPU.',
    needs: ['Rust', 'ffmpeg', 'Skia’s GPU renderer'],
    scope: 'Dmitriy Kovalenko’s library, not mine.',
  },
];
