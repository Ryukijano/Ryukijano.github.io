/**
 * The drawings, as the site draws them. Nothing is drawn here: a scene, its
 * inks, its pace and the plate printed round it all come from `src/kinetic`, so
 * a film and the page can never show two versions of one figure.
 */
import { DRAWINGS } from "../../src/data/drawings.js";
import {
  paragraph as setParagraph,
  sign as setSign,
} from "../../src/kinetic/plate.js";
import { canvasSurface, makeSheet } from "../../src/kinetic/sheet.js";
import { staticFile } from "remotion";

export type Stock = "light" | "dark";
export type Point = readonly [number, number] | number[];
type Letters = {
  size?: number;
  fill?: string;
  anchor?: "start" | "middle" | "end";
  face?: "mono" | "sans" | "serif";
  weight?: number;
  italic?: boolean;
  alpha?: number;
};
/** The part of the sheet in `src/kinetic/sheet.js` that the films use themselves. */
export type Sheet = {
  group: (
    how: { at?: Point; scale?: number; alpha?: number; clip?: Point[] },
    body: () => void,
  ) => void;
  fill: (points: Point[], ink?: string) => void;
  line: (
    points: Point[],
    style?: { close?: boolean; stroke?: string; w?: number },
  ) => void;
  text: (string: string, x: number, y: number, style?: Letters) => void;
};
export type Beat = { at: number; say: string };
export type Knob = { id: string; value: number };
export type Scene = {
  id: string;
  seconds: number;
  still: number;
  beats: Beat[];
  knobs?: Knob[];
  small?: { at?: [number, number]; scale?: number };
  setup?: (knobs: Record<string, number>) => unknown;
  draw: (
    s: Sheet,
    t: number,
    data: unknown,
    knobs: Record<string, number>,
  ) => void;
};
export type Words = { name: string; caption: string; scope: string };

export const IDS = Object.keys(DRAWINGS);
export const wordsFor = (id: string): Words =>
  (DRAWINGS as Record<string, Words>)[id];

/** A scene with everything it works out once, ready to draw any moment. */
export type Ready = {
  scene: Scene;
  knobs: Record<string, number>;
  data: unknown;
};

export const fetchScene = async (id: string): Promise<Ready> => {
  const { default: scene } = (await import(
    `../../src/kinetic/scenes/${id}.js`
  )) as { default: Scene };
  const knobs = Object.fromEntries(
    (scene.knobs ?? []).map((knob) => [knob.id, knob.value]),
  );
  return { scene, knobs, data: scene.setup?.(knobs) ?? {} };
};

const FONTS: [string, string, string, string][] = [
  ["IBM Plex Mono", "400", "normal", "ibm-plex-mono-400"],
  ["IBM Plex Sans", "400", "normal", "ibm-plex-sans-400"],
  ["IBM Plex Sans", "400", "italic", "ibm-plex-sans-italic-400"],
  ["Source Serif 4", "400 700", "normal", "source-serif-4-upright-var"],
  ["Source Serif 4", "400", "italic", "source-serif-4-italic"],
];

/** The site's own faces, from the site's own folder. */
export const loadFonts = () =>
  Promise.all(
    FONTS.map(async ([family, weight, style, file]) => {
      const face = new FontFace(
        family,
        `url(${staticFile(`fonts/${file}.woff2`)})`,
        { weight, style },
      );
      document.fonts.add(await face.load());
    }),
  );

export const sheetFor = (ctx: CanvasRenderingContext2D, stock: Stock) =>
  makeSheet(canvasSurface(ctx), stock) as unknown as Sheet;

/** A paragraph hung from [x, y, width, size], or stood on it. */
export const paragraph = setParagraph as unknown as (
  s: Sheet,
  text: string,
  place: readonly number[],
  style: Letters & { lead?: number; stand?: boolean },
) => number;
export const sign = setSign as unknown as (
  s: Sheet,
  place: readonly number[],
) => void;
