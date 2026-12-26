# Drawings that draw themselves

Every method figure on the site is a small program: a function that is given a
sheet of paper and a time, and draws that moment. The same function makes the
live figure on the page, the still underneath it, the frame or clip the studio
hands over, and the film rendered by Remotion.

```
geometry.js   points, easing, curves, hatching, repeatable random numbers
sheet.js      the sheet a drawing is made on, its five inks, and a canvas pen
svg.js        the same sheet written out as SVG
pace.js       how fast it goes by, so that every sentence can be read
plate.js      the figure with its words printed round it, for a frame or a film
player.js     runs one on the page
take.js       hands one over from the studio, as a frame, as shapes or as a film
rewrite.js    runs a reader's own version of one, on the Tools page
index.js      fetches a scene by its id
scenes/       one file per drawing; its name is its id
```

Read `scenes/quantum-walk.js` first. It is the pattern for the rest.

## A drawing

```js
export default {
  id: 'quantum-walk',          // the file's name
  seconds: 15,                 // one loop, 8 to 18 as a rule
  still: 12.4,                 // the moment held as the still: the whole idea in one picture
  beats: [                     // what is happening, as the reader watches
    { at: 0, say: 'Two walkers start in the middle of a line.' },
  ],
  knobs: [                     // optional, at most two: a number worth turning
    { id: 'coin', label: 'Quantum coin', min: 15, max: 75, step: 1, value: 45, unit: '°' },
  ],
  small: { at: [0, 10] },      // optional: how to centre it when the lettering is dropped
  setup: (knobs) => data,      // optional: the heavy sums, done once per turn of a knob
  draw(s, t, data, knobs) {},  // one moment, `t` seconds in
};
```

`draw` is pure. It keeps nothing between calls and reads no clock, no page and
no `Math.random` (use `random(seed)`), because a reader can drag it to any
moment and a film renders its frames out of order. The sheet is 640 by 400.

## The sheet

| call | draws |
|---|---|
| `s.line(points, { p, close, stroke, w, dash, cap, join, alpha })` | a line; `p` from 0 to 1 draws only the first part of it |
| `s.lines(pairs, style)` | many separate strokes at once: hatching, grids |
| `s.fill(points, ink, { alpha })` | a flat shape |
| `s.shape(pen => {…}, { fill, stroke, … })` | anything: `moveTo lineTo quadraticCurveTo bezierCurveTo arc ellipse rect closePath` |
| `s.dot(point, r, fill, { stroke, w, alpha })` | a dot |
| `s.dots(points, r, fill, { alpha })` | many dots of one size and ink, in one mark |
| `s.wash(points, [a, ink], [b, ink])` | bokashi: a shape inked from one tone at `a` to another at `b` |
| `s.splat(point, [rx, ry], turn, ink, alpha)` | one soft Gaussian |
| `s.text(string, x, y, { size, fill, anchor, face, alpha, always })` | lettering; `always` keeps it on a small figure |
| `s.group({ at, scale, turn, alpha, clip }, () => {…})` | everything inside moved, turned, faded or cut to a polygon |
| `s.mix(ink, ink, t)`, `s.tint(p)` | a tone between two inks; the paper with `p` of ink in it |

Inks are named, never written as colours: `paper`, `ink`, `muted`, `faint` (a
pencil line) and `seal`. On the dark stock `ink` is pale and `paper` is dark, so
shade with `s.tint()` and never assume that ink is the darker of the two.

## How they look

These are prints, not diagrams in boxes.

- **Show the thing itself.** A mill, a needle, a coin, a wave of probability.
  A box with a word in it is the last resort.
- **One large subject**, filling the sheet to within about 24 of its edges.
- **A mass of ink somewhere.** Woodblock prints balance line against solid
  shapes and one graded wash. A sheet of thin outlines looks like a wiring plan.
- **Pencil, then ink.** What is still to come may sit there in `faint`; it is
  inked as it happens. That is how the loop explains itself.
- **The seal picks out one thing**: the answer the caption points to. If two
  things are red, neither is.
- **Line weights:** 2.2 to 3 for the subject, 1.5 for detail, 1.2 for pencil.
- **Lettering is scarce.** At most about six words on the sheet at a time, 20
  or more in size (18 at the least), in ordinary words. The sentences under the
  figure do the explaining. The faces have no Greek letters, arrows or
  subscripts; `×`, `±`, `²`, `°` and `−` exist.
- **Motion has weight.** Things ease in and out, one at a time, and there is
  time to look. Nothing blinks, spins for its own sake or bounces.
- **The loop closes.** The last half second or so fades back to the pencil, so
  `draw(0)` and `draw(seconds)` are the same picture.

## What they may claim

A figure is evidence only for what it computes. If it shows a quantity, compute
it in the file from its definition and say in the comment above it from what. If
it is a schematic, invent nothing that looks like a result: no plausible
percentages, no fake axes. The scope line in `src/data/drawings.js` says which
of the two it is, and the beats must not say more than it does.

Beats are plain sentences in the present tense, under 88 characters, British
spelling. Read them aloud. They should make sense to someone who has not read
the page, and they carry the drawing for anyone who cannot see it.

## Looking at one

```
node scripts/look.mjs <id>                 a contact sheet of twelve moments
node scripts/look.mjs <id> --dark          on the dark stock
node scripts/look.mjs <id> --at 3,4.5      those moments, large
node scripts/look.mjs <id> --small         as on the home page
node scripts/look.mjs <id> --<knob> <n>    with a knob turned
npx vitest run tests/kinetic.test.js -t <id>
```

`look.mjs` also prints what a reader would trip over, and the weight of the
script and the still. Keep a script under 4 kB and a still under 20 kB gzipped.
