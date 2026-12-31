/**
 * Other people's software, with what it takes to run.
 * These are not projects. A row names the author in `scope`.
 */
export const TOOLS = [
  {
    name: 'Remotion',
    href: 'https://www.remotion.dev',
    what: 'Makes video from React components, by taking a browser screenshot of every frame.',
    needs: ['Node', 'a headless Chrome'],
    scope: 'It’s free for individuals and small companies, and larger ones need a licence.',
  },
  {
    name: 'fframes',
    href: 'https://github.com/dmtrKovalenko/fframes',
    what: 'Makes video from Rust code, with every frame an SVG scene rendered on the GPU.',
    needs: ['Rust', 'ffmpeg', 'Skia’s GPU renderer'],
    scope: 'Dmitriy Kovalenko wrote it.',
  },
];
