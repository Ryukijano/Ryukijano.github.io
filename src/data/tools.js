/**
 * Workbench rows: tools an agent on this site can clone and run.
 * These are not projects. A row names the author in `scope`.
 */
export const TOOLS = [
  {
    name: 'fframes',
    href: 'https://github.com/dmtrKovalenko/fframes',
    what: 'Makes video from Rust code: every frame is an SVG scene, rendered on the GPU.',
    needs: ['Rust', 'ffmpeg', 'Skia’s GPU renderer'],
    scope: 'Dmitriy Kovalenko’s library, not mine.',
  },
];
