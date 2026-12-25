/**
 * The short film for X and YouTube: seven of the drawings, a sentence each, and
 * then the wall of them. Every excerpt says what kind of picture it is, since
 * a film leaves the site without the page that explains it.
 */
import {
  Composition,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { H, W, box, lerp } from "../../src/kinetic/geometry.js";
import {
  fetchScene,
  IDS,
  loadFonts,
  paragraph,
  Ready,
  Sheet,
  sign,
  Stock,
  wordsFor,
} from "./kinetic";
import { Paper } from "./Paper";
import { useReady } from "./useReady";

type Format = "wide" | "tall";
type Props = { readonly format: Format };

type Excerpt = {
  readonly scene: string;
  /** From where to where in the drawing's own time. */
  readonly from: number;
  readonly to: number;
  readonly field: string;
  readonly say: string;
  readonly scope: string;
  readonly stock: Stock;
};

const FPS = 60;
const OPENING = 4.2;
const EACH = 5.8;
const CLOSING = 7.4;
/** How long the next sheet takes to be laid over the last, in seconds. */
const LAY = 0.55;

const EXCERPTS: Excerpt[] = [
  {
    scene: "phases",
    from: 4.4,
    to: 11.6,
    field: "Surgery",
    say: "Which phase of the operation is this? The model has to say, frame by frame.",
    scope: "A schematic, not a real operation or the model’s output.",
    stock: "dark",
  },
  {
    scene: "burgers",
    from: 3.6,
    to: 9.6,
    field: "Physics",
    say: "Where the height of the water is its speed, a swell becomes a wall.",
    scope: "The exact solution of Burgers’ equation, drawn to scale.",
    stock: "light",
  },
  {
    scene: "cache-cliff",
    from: 2.9,
    to: 11.2,
    field: "GPUs",
    say: "A GPU copies small data fast. Outgrow the cache, and it falls off a cliff.",
    scope:
      "My own microbenchmarks, on one DGX Spark. The coast between readings is drawn.",
    stock: "dark",
  },
  {
    scene: "hopfield-tour",
    from: 3,
    to: 11.6,
    field: "Search",
    say: "Swap two legs at a time, and a tangle becomes the shortest way home.",
    scope: "A real search. I checked all 1,814,400 ways round.",
    stock: "light",
  },
  {
    scene: "same-hand",
    from: 7.4,
    to: 13.6,
    field: "Diffusion",
    say: "Noise settles into a cat, by the same hand as the wave.",
    scope: "A drawing of the idea, not a model’s output.",
    stock: "dark",
  },
  {
    scene: "crossover",
    from: 1.4,
    to: 11.6,
    field: "Quantum",
    say: "Every extra qubit doubles the list of numbers a simulator must keep.",
    scope: "The areas are exact: one cell for every number.",
    stock: "light",
  },
  {
    scene: "noise-to-motion",
    from: 4,
    to: 13.6,
    field: "Robotics",
    say: "Eight points of noise line up into a way to reach.",
    scope: "A schematic, not a logged rollout.",
    stock: "dark",
  },
];
const LENGTH = OPENING + EACH * EXCERPTS.length + CLOSING;

const LAYOUT = {
  wide: {
    size: [1920, 1080] as const,
    figure: [64, 64, 1312] as const,
    field: [1436, 94, 30] as const,
    name: [1436, 116, 420, 68] as const,
    say: [64, 916, 1312, 48] as const,
    scope: [1436, 884, 420, 29] as const,
    by: [1856, 1010, 30] as const,
    title: [120, 366, 700, 150] as const,
    under: [120, 708, 640, 44] as const,
    patch: [1010, 130, 820] as const,
    wall: { columns: 6, gap: 20, top: 36, left: 19 },
    slip: [470, 414, 980, 252] as const,
  },
  tall: {
    size: [1080, 1920] as const,
    figure: [0, 600, 1080] as const,
    field: [64, 330, 36] as const,
    name: [64, 352, 952, 104] as const,
    say: [64, 1330, 890, 64] as const,
    scope: [64, 1676, 860, 32] as const,
    by: [1016, 236, 36] as const,
    title: [64, 300, 952, 190] as const,
    under: [64, 720, 900, 58] as const,
    patch: [64, 924, 780] as const,
    wall: { columns: 3, gap: 16, top: 18, left: 107 },
    slip: [50, 834, 980, 252] as const,
  },
};

const eased = (t: number, from: number, length: number) =>
  interpolate(t, [from, from + length], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.3, 0, 0.1, 1),
  });

const all = new Map<string, Ready>();
const prepare = async () => {
  await loadFonts();
  for (const id of IDS) if (!all.has(id)) all.set(id, await fetchScene(id));
  return true;
};

/** A drawing at `t`, `wide` across, with its corner at (x, y). */
const hang = (
  s: Sheet,
  id: string,
  t: number,
  [x, y, wide]: readonly [number, number, number],
  small = false,
) => {
  const { scene, data, knobs } = all.get(id) as Ready;
  s.group({ at: [x, y], scale: wide / W, clip: box(0, 0, W, H) }, () => {
    if (small) s.group(scene.small ?? {}, () => scene.draw(s, t, data, knobs));
    else scene.draw(s, t, data, knobs);
  });
};

const opening = (s: Sheet, t: number, format: Format) => {
  const { title, under, patch, by } = LAYOUT[format];
  // The first thing that happens is a picture being cut: a wave, in its square.
  const [x, y, wide] = patch;
  const scale = wide / 328;
  s.group({ at: [x, y], scale, clip: box(-4, -4, 336, 336) }, () =>
    s.group({ at: [-156, -36] }, () => {
      const { scene, data, knobs } = all.get("same-hand") as Ready;
      scene.draw(s, lerp(0.35, 3.9, eased(t, 0, 3)), data, knobs);
    }),
  );
  paragraph(s, "Kinetic Studio", title, {
    face: "serif",
    weight: 600,
    lead: 1,
  });
  paragraph(s, "Pictures of my research that draw themselves.", under, {
    face: "serif",
    lead: 1.3,
  });
  sign(s, by);
};

const excerpt = (s: Sheet, one: Excerpt, t: number, format: Format) => {
  const { figure, field, name, say, scope, by } = LAYOUT[format];
  const at = interpolate(t, [0, EACH + LAY], [one.from, one.to], {
    extrapolateRight: "clamp",
  });
  hang(s, one.scene, at, figure);
  s.text(one.field, field[0], field[1], {
    size: field[2],
    face: "sans",
    fill: "muted",
  });
  paragraph(s, wordsFor(one.scene).name, name, {
    face: "serif",
    weight: 600,
    lead: 1.05,
  });
  paragraph(s, one.say, say, { face: "serif", lead: 1.25 });
  paragraph(s, one.scope, scope, {
    face: "sans",
    italic: true,
    fill: "muted",
    stand: true,
  });
  sign(s, by);
};

/** One had the opening to itself, and thirty fill the wall. */
const HUNG = IDS.filter((id) => id !== "same-hand");

/** All of them at once, each on its own clock, and then where to find them. */
const closing = (s: Sheet, t: number, format: Format) => {
  const { wall, slip, size } = LAYOUT[format];
  const across = size[0] - 2 * wall.left;
  const wide = (across - (wall.columns - 1) * wall.gap) / wall.columns;
  const high = (wide * H) / W;
  HUNG.forEach((id, k) => {
    const [i, j] = [k % wall.columns, Math.floor(k / wall.columns)];
    // Dealt out from the middle.
    const far = Math.hypot(
      i - (wall.columns - 1) / 2,
      j - (HUNG.length / wall.columns - 1) / 2,
    );
    const here = eased(t, 0.25 + 0.16 * far, 0.5);
    if (here <= 0) return;
    const { scene } = all.get(id) as Ready;
    const x = wall.left + i * (wide + wall.gap);
    const y = wall.top + j * (high + wall.gap);
    s.group({ alpha: here }, () =>
      hang(
        s,
        id,
        Math.min(scene.seconds, scene.still - 3 + 0.6 * t),
        [x, y + 24 * (1 - here), wide],
        true,
      ),
    );
  });

  const [x, y, w, h] = slip;
  const laid = eased(t, 2.6, 0.6);
  if (laid <= 0) return;
  s.group({ at: [0, 40 * (1 - laid)], alpha: laid }, () => {
    s.fill(box(x, y, w, h), "paper");
    s.line(box(x, y, w, h), { close: true, w: 3 });
    const middle = x + w / 2;
    s.text("Drawings to stop, turn and take away", middle, y + 84, {
      size: 46,
      face: "serif",
      weight: 600,
      anchor: "middle",
    });
    s.text("ryukijano.github.io/studio", middle, y + 146, {
      size: 38,
      face: "mono",
      anchor: "middle",
    });
    sign(s, [middle + 150, y + h - 38, 30]);
  });
};

const ReelFilm: React.FC<Props> = ({ format }) => {
  const t = useCurrentFrame() / FPS;
  const { width, height } = useVideoConfig();
  if (!useReady(prepare)) return null;

  // Each sheet is laid over the one before it, from the right.
  const sheets = [
    { from: 0, stock: "light" as Stock, draw: opening },
    ...EXCERPTS.map((one, k) => ({
      from: OPENING + k * EACH,
      stock: one.stock,
      draw: (s: Sheet, at: number) => excerpt(s, one, at, format),
    })),
    {
      from: OPENING + EXCERPTS.length * EACH,
      stock: "light" as Stock,
      draw: closing,
    },
  ];
  const now = sheets.findLastIndex(({ from }) => t >= from);
  const over = now ? eased(t, sheets[now].from, LAY) : 1;

  return (
    <Paper
      width={width}
      height={height}
      paint={(lay) => {
        const under = sheets[now - 1];
        if (over < 1) {
          under.draw(lay(under.stock), t - under.from, format);
        }
        const { from, stock, draw } = sheets[now];
        const s = over < 1 ? lay(stock, true) : lay(stock);
        const x = width * (1 - over);
        s.group({ at: [x, 0], clip: box(0, 0, width, height) }, () => {
          s.fill(box(0, 0, width, height), "paper");
          draw(s, t - from, format);
        });
        if (over < 1)
          s.line(
            [
              [x, 0],
              [x, height],
            ],
            { w: 3, stroke: "faint" },
          );
      }}
    />
  );
};

export const Reel: React.FC = () => (
  <>
    {(["wide", "tall"] as const).map((format) => (
      <Composition
        key={format}
        id={`Reel-${format}`}
        component={ReelFilm}
        durationInFrames={Math.round(LENGTH * FPS)}
        fps={FPS}
        width={LAYOUT[format].size[0]}
        height={LAYOUT[format].size[1]}
        defaultProps={{ format }}
      />
    ))}
  </>
);
