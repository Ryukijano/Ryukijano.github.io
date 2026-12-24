# media/

Source images from earlier versions of the site, kept out of `public/` unless
they appear in a project case study.

Anything in `public/` is copied verbatim into `dist/` and deployed, so an
unreferenced file there is bytes every visitor's CDN edge carries for nothing —
this directory was 94% of a 59 MB deploy. These files are still tracked, so
they remain available as case-study figures (see the `figure:` field in
`src/data/portfolio.js`); they just are not shipped until something references
them.

**To use one:** re-encode it first. `doom_ppo.gif` is 7.8 MB and
`ant_bullet.gif` is 7.4 MB — a multi-megabyte GIF on a case study would undo
the restraint the rest of the site is built on. Palette-reduce, drop the
frame rate, and keep a still poster for `prefers-reduced-motion`, then put
the result in `public/assets/media/`.

`scripts/check-budget.mjs` fails the build if anything in `dist/` is
unreferenced, which is what keeps this boundary honest.

## Deployed demos

Most case studies include a looping GIF. The pothole preprint uses the paper’s
own figures (PNW dashcam samples, the ESRGAN–YOLOv7 pipeline, and LR vs SR
detections) instead of a schematic GIF. The ViZDoom rollout is palette-reduced
from a cropped capture. The surgical figure is an animated WebP, because a
GIF's palette spoils endoscope frames. Each loop keeps a WebP/AVIF poster so
reduced-motion visitors see a still.

**Before adding a clinical capture,** black out whatever the recorder printed
on it: date, time, patient line, device model and serial number. Check the
still at full size as well as the loop.

## Figure format

`/work/deep-rl-and-hugging-face` is one example. The original `doom_ppo.gif`
was 7.8 MB; cropped, palette-reduced and still looping it is under 500 kB,
with a 50 kB AVIF poster so the box is filled when motion is off.

```js
figure: {
  kind: 'image',
  src: '/assets/media/doom-ppo.gif',
  poster: '/assets/media/doom-ppo-poster.avif',   // required for looping GIFs
  width: 240,
  height: 180,                                    // both required: no layout shift
  alt: 'A PPO agent playing Doom: …',
  caption: 'The PPO agent in ViZDoom, eight seconds of one rollout.',
  scope: 'One recorded rollout from a course exercise in ViZDoom.',
}
```

`scope` is not optional, and the tests enforce it. A figure that oversells is
worse than no figure, which is the same stance every project's `Scope:` clause
takes.

A typical encode from a short capture:

```sh
ffmpeg -i in.mp4 -vf "fps=8,scale=640:-1:flags=lanczos,split[s0][s1];\
[s0]palettegen=max_colors=64:stats_mode=diff[p];\
[s1][p]paletteuse=dither=bayer:bayer_scale=5" -loop 0 out.gif
gifsicle -O3 --lossy=40 -o out.gif out.gif
```

Cut the poster from the frame that carries the figure's information. For an
animation that builds up, that is usually the last frame, never an empty
first one: the poster is the whole figure for anyone with motion turned off.
Before shipping a generated loop, look at every frame. Check that the caption
and alt text describe what is actually drawn, and cut camera jumps and
out-of-place objects rather than captioning around them.

## Computed figures

Four figures are computed for the page rather than drawn, so their scope
lines can say exactly what they show. The notes below record how each one was
made. The Ant and the pothole blink are cut from real material.

- **Hopfield tour** (`hopfield-method.gif`). The eleven dots are the original
  illustration's first frame. The tour is a best-improvement 2-opt run (seed
  2792) from a tangle with 32 crossings, taking 7 swaps to the optimum.
  Held–Karp confirms the optimum at 937.8 px.
- **Burgers** (`burgers-shock.gif`, Physics-Informed NN). Exact solution by
  Cole–Hopf with 200-point Gauss–Hermite quadrature, 44 time slices on 481
  points. Peak |u| is 1.0, and the slope at x = 0 already reaches 38 by t ≈
  0.33, just after theory puts the shock, at 1/π ≈ 0.32.
- **LABS** (`labs-barker.gif`, iQuHACK 2026). Tabu search, tenure 6, seed
  2781. Energy goes 302 → 118 → 54 → 30, wanders, then lands on 6 at step 26.
  The final sequence `+++++--++-+-+` has sidelobes 0, 1, 0, 1, … and merit
  factor 14.08.
- **Surface code** (`surface-code-decode.gif`, Quantum Error Correction).
  Distance-5 rotated code, 12 Z checks. Errors on data qubits (1,4), (3,3) and
  (3,4) light 4 checks. The weight-3 matching flips (1,4), (2,3) and (2,4).
  The errors and the correction together are the X plaquette at (2,3), so
  there is no logical error.
- **Ant** (`ant-pybullet.gif`, Deep RL, a capture).
  `media/assets/images/ant_bullet.gif`, cropped past the pillarbox and the
  horizon, first 5 s at 8 fps, 24 flat colours. The source capture is already
  speckled.
- **Pothole** (`pothole-blink.gif`, from the paper). The six panels of Figure
  4 were located from the white gutters. Each ESRGAN panel is drawn into its
  low-res twin's box, so only the boxes move.

The drawn figures use paper, `--color-ink`, `--color-ink-muted` and
`--color-seal` only, with IBM Plex Mono labels, 12 fps, no dithering, a held
final frame, and a paper wipe back to the start.

`assets/media/pinn-method.gif` and `assets/media/syndrome-net-decode.gif`
(with their posters) are the figures that Burgers and the surface code
replaced. They are kept as sources, not shipped.

## Schematics

Six figures are drawn in lines by `scripts/schematics.mjs` and rendered by
`scripts/make-schematics.mjs`, which writes the loop, its still for reduced
motion and, for the three on the home page, a heavier still without the small
lettering. The CUDA bandwidth still on the home page comes from the same place. They replaced older diagrams whose text was baked in, and in places
wrong: a burnt mill that “no longer exists”, an energy curve that rose to its
minimum, a robot policy with a microphone it does not have.

    node scripts/make-schematics.mjs            # all of them
    node scripts/make-schematics.mjs dalton-mills

- **Dalton Mills** (`dalton-mills.gif`). A mill in true perspective, drawn from
  no photograph in particular. Ten cameras ink the bays they face; the roof and
  the far end are dashed in the seal, because no camera sees them.
- **H-cGQE** (`h-cgqe-gic2026.gif`). H₂ at 0.74 Å. The bars are its fifteen
  Pauli terms and the words are the recorded circuit, both from the project’s
  public archive. The curve is that circuit’s energy as its first angle turns,
  computed in the script: 20.52 mHa above exact at Hartree–Fock. The ball stops
  at the recorded 0.147 mHa.
- **SQD** (`sqd-krylov.gif`). Computed for a two-orbital model of an atom on a
  metal. Bars are its ground state read through a 7% error on each qubit; the
  levels start at the matrix diagonal and end at its eigenvalues.
- **Shor** (`shor-algorithm.gif`). 7ˣ mod 15, and the exact chance of each
  reading of an eight-qubit register.
- **Gemma-Le** (`vla-diffusion.gif`). One camera, one sentence, twelve layers,
  fifty passes, eight steps, as in the model card. The scene and the path are
  drawn, and the arm’s joints are solved so the hand follows it.
- **FET-VAE** (`fetvae-prediction.gif`). Three frames in, three out. The strips
  have the proportions of the code (128, 64 and 3); their values are invented.

## Stop-motion method loops

Five loops are drawn plates, layered after the prose and the evidence
figures. Reduced motion keeps each still poster and does not fetch the GIF.
`scripts/make-stopmotion.mjs` copies four of them from the authored SVG
frames once they verify as GIF89a with a NETSCAPE loop of 0, and draws the
fifth.

- **Blackwell cliff** (`blackwell-cliff.gif`), after “The 128 GB is not HBM”.
  Ink bars from the write-up only. The seal line is the rated 273 GB/s
  LPDDR5X peak. No HBM bar.
- **QuantumForge spiral** (`quantumforge-spiral.gif`), after the Aer
  crossover. Prussian helix. Seal only on the Aer line at 19 qubits.
- **B3tt3r turntable** (`b3tt3r-turntable.gif`). Match, then depth, then mesh.
  The generated still stays as the first figure.
- **Quantum Buddies patch** (`quantum-buddies-patch.gif`). Three names, one
  circuit line. A banner, not a result.
- **Glitch wave** (`glitch-wave.gif`), on the 404 only. Decoration. No seal.

The Hopfield tour’s first frame is still the eleven dots. Its hold was 830 ms
and is now 120 ms, under the 300 ms cap. The recorded and computed figures
named in the stop-motion plan are otherwise untouched.

## Pinned studies

Three motifs for the `/figures` gallery, redrawn from pinned references —
never traced, never copied. Each is a flat SVG: strokes only (plus square
pads on the tree), square caps and joins, no blur. Ink and muted ink arrive
as `ink`, `muted-stroke`, `ink-fill` and `muted-fill` classes that the page
maps to its own tokens, so the files themselves name no colour and print on
both stocks. The seal stays out: the one-accent rule is asserted, so the
picked-out line in each study is muted ink.
`scripts/make-studies.mjs` draws them; run it to regenerate.

- **Spiral tunnel** (`study-spiral.svg`). Nine concentric rings with widening
  gaps for the tunnel mouth, an ink spiral winding out over three and a
  quarter turns, and a shorter muted thread offset half a turn. After the red
  wireframe spiral pin.
- **Wave lines** (`study-wave.svg`). Thirteen sine runs across the sheet, the
  middle one in muted ink, amplitude swelling toward the centre. After the blue
  wave-motion pin.
- **Circuit tree** (`study-circuit-tree.svg`). A trunk rising from a muted root
  pad through three bifurcating tiers of orthogonal traces to square ink
  pads, one of them muted. After the wireframe-tree and circuit-board pins.

## What is NOT usable here

Worth knowing before reaching for something:

- `*-demo.png` (gemma-groot, pothole-detection, quantum-variational,
  robotics-manipulation, lora-dreambooth) are **generated placeholder cards** —
  a flat colour with the project name set in bold sans. Not screenshots.
- `neural-network-architecture.png` and `reinforcement-learning-diagram.png`
  are generic textbook illustrations, not work from these projects.
- `diffusion.png` and `nightcity.jpg` are real generated images but their
  provenance is ambiguous — they could belong to the JAX Diffusers sprint or
  the LoRA/DreamBooth work. Attributing them is an editorial call.
- `ant_bullet.gif` is a genuine PyBullet Ant rollout. It now ships, cropped
  and re-encoded, as `ant-pybullet.gif`, the Deep RL case study's second
  figure.
