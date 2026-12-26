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

Method figures are drawn live by the programs in `src/kinetic/scenes`, and their
stills are printed by the build, so neither is kept here. What ships from this
folder is recorded material. The pothole preprint uses the paper’s own figures
(PNW dashcam samples, the ESRGAN–YOLOv7 pipeline, and LR vs SR detections). The
Xraybot, action-ranking and WarpPhysics figures come from those projects' public
repositories, cropped and re-encoded. The
ViZDoom rollout is palette-reduced from a cropped capture. The surgical figure is an animated WebP, because a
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

## Captures that ship

- **Ant** (`ant-pybullet.gif`, Deep RL).
  `media/assets/images/ant_bullet.gif`, cropped past the pillarbox and the
  horizon, first 5 s at 8 fps, 24 flat colours. The source capture is already
  speckled.
- **Pothole** (`pothole-blink.gif`, from the paper). The six panels of Figure
  4 were located from the white gutters. Each ESRGAN panel is drawn into its
  low-res twin's box, so only the boxes move.

## Retired figures

`media/retired/` holds the loops, stills and generated illustrations that the
live drawings replaced, with the stop-motion frames some were made from. None
ships. The scripts that made them are in the git history. Don't bring one back
without checking its claims against the drawing that took its place: several had
wrong text baked into them.

`assets/media/pinn-method.gif` and `assets/media/syndrome-net-decode.gif`
(with their posters) are older still, and kept for the same reason.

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
