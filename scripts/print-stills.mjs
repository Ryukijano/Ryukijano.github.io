/**
 * The stills under the live drawings, printed by the build from the programs
 * themselves, so a drawing and its still can never fall out of step. Each comes
 * on both stocks, and again with heavier lines and no lettering for the wall of
 * small ones.
 */
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { DRAWINGS } from '../src/data/drawings.js';
import { STOCKS } from '../src/kinetic/sheet.js';

const SCENES = resolve(import.meta.dirname, '../src/kinetic/scenes');
const FOLDER = 'assets/drawings/';

export const ids = readdirSync(SCENES).map((file) => file.replace(/\.js$/, ''));

export function printStills() {
  let server = false;
  return {
    name: 'print-stills',
    configResolved(config) {
      server = Boolean(config.build.ssr);
    },
    async generateBundle() {
      if (server) return;
      const { drawSvg } = await import('./draw-svg.mjs');
      for (const id of ids) {
        const { default: scene } = await import(`${SCENES}/${id}.js`);
        for (const stock of Object.keys(STOCKS)) {
          // Only what hangs on the wall is ever seen small.
          for (const small of DRAWINGS[id] ? [false, true] : [false]) {
            const source = drawSvg(scene, scene.still, { stock, small });
            this.emitFile({ type: 'asset', fileName: `${FOLDER}${id}-${stock}${small ? '-small' : ''}.svg`, source });
          }
        }
      }
    },
    configureServer(dev) {
      dev.middlewares.use(`/${FOLDER}`, async (req, res, next) => {
        const [, id, stock, small] = req.url.match(/^\/?([\w-]+?)-(light|dark)(-small)?\.svg/) ?? [];
        if (!ids.includes(id)) return next();
        // Through Vite, so that an edit to a drawing shows in its still as well.
        const [{ drawSvg }, { default: scene }] = await Promise.all(
          ['/scripts/draw-svg.mjs', `/src/kinetic/scenes/${id}.js`].map((file) => dev.ssrLoadModule(file)),
        );
        res.setHeader('Content-Type', 'image/svg+xml');
        return res.end(drawSvg(scene, scene.still, { stock, small: Boolean(small) }));
      });
    },
  };
}
