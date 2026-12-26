/** Any one drawing as a finished plate, with its words printed round it. */
import { useCallback } from "react";
import {
  CalculateMetadataFunction,
  Composition,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { moments } from "../../src/kinetic/pace.js";
import { FORMATS, printPlate } from "../../src/kinetic/plate.js";
import { fetchScene, loadFonts, Stock, wordsFor } from "./kinetic";
import { Paper } from "./Paper";
import { useReady } from "./useReady";

type Props = {
  readonly scene: string;
  readonly stock: Stock;
  readonly format: keyof typeof FORMATS;
};

const FPS = 60;
const load = async (id: string) => {
  const [it] = await Promise.all([fetchScene(id), loadFonts()]);
  // The same clock as the page, so every step stays up long enough to read.
  return { it, times: moments(it.scene, FPS) };
};

const measure: CalculateMetadataFunction<Props> = async ({ props }) => {
  const { times } = await load(props.scene);
  const [width, height] = FORMATS[props.format].size;
  return {
    durationInFrames: times.length,
    width,
    height,
    defaultOutName: `${props.scene}-${props.format.replace(":", "x")}-${props.stock}`,
  };
};

const PlateFilm: React.FC<Props> = ({ scene, stock, format }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ready = useReady(useCallback(() => load(scene), [scene]));
  if (!ready) return null;
  const { it, times } = ready;
  return (
    <Paper
      width={width}
      height={height}
      paint={(lay) =>
        printPlate(
          lay(stock),
          { ...it, t: times[frame] },
          {
            format,
            words: wordsFor(scene),
            address: `ryukijano.github.io/studio/${scene}`,
          },
        )
      }
    />
  );
};

export const Plate: React.FC = () => (
  <Composition
    id="Plate"
    component={PlateFilm}
    calculateMetadata={measure}
    durationInFrames={1}
    fps={FPS}
    width={1920}
    height={1080}
    defaultProps={{ scene: "hopfield-tour", stock: "light", format: "16:9" }}
  />
);
