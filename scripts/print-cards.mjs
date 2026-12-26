/**
 * The picture a link to a page carries when somebody shares it: the page's own
 * figure, what it is called and where it is, 1200 by 630. Printed by the build
 * from the same programs as the figures, so there is nothing to keep in step.
 */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { DRAWINGS } from '../src/data/drawings.js';
import { allProjects, projectFigures } from '../src/data/portfolio.js';
import { H, W } from '../src/kinetic/geometry.js';
import { paragraph, sign } from '../src/kinetic/plate.js';
import { POSTCARD, STOCKS, makeSheet } from '../src/kinetic/sheet.js';
import { svgSurface } from '../src/kinetic/svg.js';
import { defaults, prepare } from './draw-svg.mjs';
import { letter } from './lettering.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const FOLDER = '/assets/cards/';
const SIZE = { width: 1200, height: 630 };
const PAPER = STOCKS.light.paper;
/** Where the figure goes, in the shape of a drawing. */
const [X, Y, WIDE] = [44, 44, 784];
const TALL = (WIDE * H) / W;
/** The column beside it. */
const [LEFT, COLUMN] = [872, 284];

/** What each page's card shows. A page that is not here carries the plate. */
export const CARDS = {
  '/studio': { file: 'studio', alt: 'Thirty small ink drawings hung in five rows of six.', wall: true },
  ...Object.fromEntries(Object.entries(DRAWINGS).map(([id, { name, alt }]) => [`/studio/${id}`, { file: id, title: name, alt, scene: id }])),
  ...Object.fromEntries(
    allProjects().map((project) => {
      const { scene, alt, poster, src } = projectFigures(project)[0];
      return [`/work/${project.slug}`, { file: `work-${project.slug}`, title: project.title, alt, scene, still: poster ?? src }];
    }),
  ),
};
export const cardSrc = ({ file }) => `${FOLDER}${file}.jpg`;

const fetchScene = async (id) => (await import(`../src/kinetic/scenes/${id}.js`)).default;

/** One drawing at its still, on part of a larger sheet. */
async function hang(surface, id, at, wide, small) {
  const scene = await fetchScene(id);
  const knobs = defaults(scene);
  const s = makeSheet(surface, 'light', small ? POSTCARD : undefined);
  const frame = [[0, 0], [W, 0], [W, H], [0, H]];
  s.group({ at, scale: wide / W, clip: frame }, () =>
    s.group((small && scene.small) || {}, () => scene.draw(s, scene.still, prepare(scene, knobs), knobs)),
  );
}

/** The largest size at which the longest word fits the column, and the rest fits beside the figure. */
function fit(s, title) {
  for (let size = 52; ; size -= 1) {
    const style = { size, face: 'serif', weight: 600 };
    const widest = Math.max(...title.split(' ').map((word) => s.measure(word, style)));
    if (widest <= COLUMN && s.measure(title, style) * size * 1.08 <= COLUMN * TALL * 0.8) return size;
  }
}

async function draw(path, { title, scene, still, wall }) {
  const surface = svgSurface({ letter });
  const s = makeSheet(surface, 'light');
  if (wall) {
    const [across, gap] = [6, 14];
    const wide = (SIZE.width - 2 * 30 - (across - 1) * gap) / across;
    const tall = (wide * H) / W;
    const top = (SIZE.height - 5 * tall - 4 * gap) / 2;
    for (const [k, id] of Object.keys(DRAWINGS).entries()) {
      await hang(surface, id, [30 + (k % across) * (wide + gap), top + Math.floor(k / across) * (tall + gap)], wide, true);
    }
    return surface.svg({ ...SIZE, paper: PAPER });
  }
  if (scene) await hang(surface, scene, [X, Y], WIDE);
  else if (still) s.line([[X, Y], [X + WIDE, Y], [X + WIDE, Y + TALL], [X, Y + TALL]], { close: true, stroke: 'faint', w: 2, join: 'miter' });
  paragraph(s, title, [LEFT, Y - 8, COLUMN, fit(s, title)], { face: 'serif', weight: 600, lead: 1.08 });
  s.text(`ryukijano.github.io${path}`, X, 590, { size: 22, face: 'sans', fill: 'muted' });
  sign(s, [SIZE.width - X, 590, 28]);
  return surface.svg({ ...SIZE, paper: PAPER });
}

export async function printCards(dist) {
  mkdirSync(join(dist, FOLDER), { recursive: true });
  await Promise.all(
    Object.entries(CARDS).map(async ([path, card]) => {
      let sheet = sharp(Buffer.from(await draw(path, card)));
      if (card.still) {
        const picture = await sharp(join(ROOT, 'public', card.still))
          .resize(WIDE - 4, Math.round(TALL) - 4, { fit: 'contain', background: PAPER })
          .toBuffer();
        sheet = sheet.composite([{ input: picture, left: X + 2, top: Y + 2 }]);
      }
      await sheet.jpeg({ quality: 80, chromaSubsampling: '4:4:4', mozjpeg: true }).toFile(join(dist, cardSrc(card)));
    }),
  );
  return Object.keys(CARDS).length;
}
