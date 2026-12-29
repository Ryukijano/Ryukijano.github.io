/**
 * The picture a link to a page carries when somebody shares it: the page's own
 * figure, what it is called and where it is, 1200 by 630. Printed by the build
 * from the same programs as the figures, so there is nothing to keep in step.
 */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { allProjects, projectFigures } from '../src/data/portfolio.js';
import { H, W } from '../src/kinetic/geometry.js';
import { paragraph, sign } from '../src/kinetic/plate.js';
import { STOCKS, makeSheet } from '../src/kinetic/sheet.js';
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
export const CARDS = Object.fromEntries(
  allProjects().map((project) => {
    const { scene, alt, poster, src } = projectFigures(project)[0];
    return [`/work/${project.slug}`, { file: `work-${project.slug}`, title: project.title, alt, scene, still: poster ?? src }];
  }),
);
export const cardSrc = ({ file }) => `${FOLDER}${file}.jpg`;

const fetchScene = async (id) => (await import(`../src/kinetic/scenes/${id}.js`)).default;

/** A drawing at its still, on part of a larger sheet. */
async function hang(s, id) {
  const scene = await fetchScene(id);
  const knobs = defaults(scene);
  const frame = [[0, 0], [W, 0], [W, H], [0, H]];
  s.group({ at: [X, Y], scale: WIDE / W, clip: frame }, () => scene.draw(s, scene.still, prepare(scene, knobs), knobs));
}

/** The largest size at which the longest word fits the column, and the rest fits beside the figure. */
function fit(s, title) {
  for (let size = 52; ; size -= 1) {
    const style = { size, face: 'serif', weight: 600 };
    const widest = Math.max(...title.split(' ').map((word) => s.measure(word, style)));
    if (widest <= COLUMN && s.measure(title, style) * size * 1.08 <= COLUMN * TALL * 0.8) return size;
  }
}

async function draw(path, { title, scene, still }) {
  const surface = svgSurface({ letter });
  const s = makeSheet(surface, 'light');
  if (scene) await hang(s, scene);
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
