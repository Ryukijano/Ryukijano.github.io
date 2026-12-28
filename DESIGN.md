# Design system

The written record of decisions that `src/index.css` implements and
`tests/tokens.test.js` enforces. Read this before changing the stylesheet; if a
test fails, this file says whether the decision was deliberate.

## Two identities, kept apart

**The work is the subject. The artwork is the expression. The website is the
medium.** Everything below follows from keeping those three in that order.

### What the site says

The site is about a person who builds and studies intelligent systems, and whose
interest began with video games and moved to building. It is not about pictures,
and it is not about itself.

- **Work comes first.** Home runs: who this is; what they work on; selected work;
  how they got here; recent writing; one thing to play with; how to reach them.
  How the site and its pictures were made is not on the site at all: it is in this
  repository. A caption says what a figure shows and, where it could be mistaken
  for a result, that it is an illustration. `tests/voice.test.js` reads every page.
- **No picture, paper, ink, print or frame as a metaphor** in the prose, and no
  artwork offered as the reason for a project. An artwork is there because the
  author likes it, and the copy does not explain it.
- **Every project says what kind of thing it is** (`KINDS` in `portfolio.js`):
  peer-reviewed paper, preprint, research project, software, reproduction,
  prototype, hackathon, learning exercise. An exercise is never dressed as a paper.
- **Every number carries its scope**, and one caveat is enough. A card says what
  the thing does; the page says where it stops.
- **Interests may sit side by side.** Quantum computing, graphics and surgical
  video are not made to follow from one another.
- **Credit is part of the fact.** A textbook's notebooks, a course's demo and
  another lab's model are named as theirs.
- **Jobs and degrees are left to the CV**, with their dates.

`redesign/editorial-revision.md` has the audit, the sources and the voice.

### How the site looks

A print hung on washi paper. The paper is the ground, the ink is one colour, the
seal is the only accent, and the *kento* registration marks live in the paper
margin, off the art, the way they do on a real block print. Interior pages are
sheets from the same press, with the same marks in their own margins.

The light stock stays washi. The dark stock answers the owner's request for a
night setting: indigo-black paper, warm ink, and the same single vermilion seal.
Neither uses a blurred shadow, and the grain stays *under* the text.

Pictures here can be made in front of the reader. Every moving print can be seen
as a print, as pixels and as a wireframe, and every method figure is a program
that draws itself. See *The moving prints* and *Drawings that draw themselves*.
That is how the site looks. It is never what a paragraph is about.

One name is used throughout, Gyanateet Dutta. The site once split the work
between three handles; projects are now filed by subject (Graphics & Systems,
AI & Robotics, Quantum Computing) and may belong to more than one.

## Palette — twelve tokens

| token | value | role |
|---|---|---|
| `--color-washi` | `#f4f2ed` | near-white paper |
| `--color-washi-lift` | `#fffdf7` | the title slip |
| `--color-washi-deep` | `#e9e6df` | the sheet under a plate still loading |
| `--color-ink` | `#1a237e` | the wave's Prussian indigo; all body text |
| `--color-ink-muted` | `#535896` | metadata, captions, secondary text |
| `--color-rule` | `ink` at 0.18 | every hairline |
| `--color-seal` | `#a8301b` | the artist's vermilion — the only accent |
| `--color-seal-bright` | `#c8452c` | the seal chip only |
| `--color-void` | `#000000` | the ground of an optic, on both stocks; no text goes on it |
| `--color-bloom-deep`, `-sky`, `-ember` | `#3949ab`, `#7fa3e6`, `#d9694f` | the three glows behind the page, and nothing else |

Measured contrast, and the floors the tests hold:

| pair | ratio | floor |
|---|---|---|
| ink on washi | **11.84** | ≥ 7.0 (AAA) |
| ink on washi-lift | **13.02** | ≥ 7.0 |
| ink-muted on washi | **5.86** | ≥ 4.5 (AA) |
| ink-muted on washi-lift | **6.44** | ≥ 4.5 |
| seal on washi | **6.05** | ≥ 4.5 |
| seal on washi-lift | **6.65** | ≥ 4.5 |

The lighter stock gives muted ink more headroom than the earlier cream paper.
These values are still tested as floors, not as arbitrary targets.

`--color-seal-bright` belongs only on `.seal`, which is `aria-hidden` and
decorative. On near-white washi it clears 4.32:1, below AA; the actual text
accent remains `--color-seal`.

### Where the accent is allowed

The seal marks exactly two things:

1. **Scope and evidence** — `.scope__label`.
2. **Interaction** — focus, hover, the active nav item, text selection, and a
   check that the reader's own click has lit in the surface-code toy.

Nothing else. `tests/tokens.test.js` walks every rule that references
`--color-seal` and fails on any selector that is neither of those, because an
accent that starts appearing elsewhere stops meaning either.

Inside a drawing the seal has the same job in another form: it picks out the one
thing the caption points to. If two things are red, neither is. On a printed
plate, a share card or a film it also signs the sheet, as an artist's seal does.

## Type — three families, one scale

- **Source Serif 4** — body and display. The site's voice. Keeps its `opsz`
  axis: 41.6px display against 17px body is real optical work.
- **IBM Plex Sans** — UI, metadata and every small label. Weight 400 only, with
  `font-variant-numeric: tabular-nums` where years stand in a column.
- **IBM Plex Mono** — code, BibTeX, and the lettering inside a drawing. Nothing
  else on a page. It used to set years and labels as well.

A 1.25 modular scale on a 17px body, `--step--1` (0.85rem) through `--step-5`
(3.24rem). The tests assert the ratio holds at 1.25 ± 0.02, so a one-off size
cannot quietly enter the scale. `--step-6` to `--step-10` continue it for one use,
the name and page titles.

**Below its opening a page has four sizes**: a heading (`--step-4`), a title
(`--step-2`), text (`--step-0`) and small (`--step--1`). Within a size, weight,
family and colour do the telling apart. All running text is one size: no lead
paragraph larger than the ones after it. Nothing is under 13px. A smaller step for
tracked capitals was dropped on 26 December 2026.

**Labels are sentences.** No capitals, no tracking, no boxes, and none of them
above a heading: what a thing is and when it is from stand in a plain line under
its title (`.byline`, `.catalog__lane`).

Note the layout constants (`--measure`, `--edge`) are on a 16px root
while the type is on 17px — `html` sets no `font-size`; the 17px comes from
`body`. Worth knowing before adjusting either.

### Measures

- `--measure: 40rem` — the sheet.
- `--measure-wide: 58rem` — the work catalogue.
- `--measure-read: 34rem` — the column of running text.
- `--page-measure` — the current sheet's trim size, which the kento marks and
  the atmosphere's clip follow.
- `--nav-measure: 82rem` — the bar, on every page. It used to follow
  `--page-measure`, which moved the links sideways on each route change once
  the pages stopped sharing a width.

## The checklist

On 26 December 2026 the owner asked for the pages to follow Google's
[gemini-frontend-design](https://github.com/google-gemini/demolab/tree/main/skills/gemini-frontend-design)
skill. What it changed: the labels above headings went, and the boxes round them;
three text sizes went; the opening holds one sentence and one link; the name grew
to fill its half of the screen; the home page's numbers no longer outrank its
headings; and copy that talked about the site's own pictures was cut.

What it did not change, because the owner had already chosen it: the washi and
vermilion palette, the serif with a sans, Mono inside drawings and code, and an
opening with the print to one side. The hero prints are 563 px wide portraits, and
would be a blur across a whole screen.

## Space

Six tokens on a 1.6 ratio (`--space-1` 0.25rem … `--space-6` 3.2rem), which
rhymes with the type scale. Before them there were twenty ad-hoc values and
three different section separations on the same page.

## The moving prints

Thirty-five supplied pictures run through the site: thirty-four moving prints and
the cat. They are the furniture of the pages, not a gallery. No caption ties one to
a piece of research, and **a print is never evidence**: figures and results live
in the project record and carry a scope line; prints carry only alt text.

**Where they hang.** The home page opens on one large print beside the name,
the coastal cove on washi and the moonlit pine on indigo. Three more stand in the
water further down (see *The optics*). The essay ends on the figure at a beige
computer in a meadow. Work holds one print
beside each year and turns it as the reader scrolls. Research, Playground, Writing
and Tools open on one each, and About on a whole one, uncropped. A case study ends
with a strip leading to the next project, and the cat sleeps on the footer's ledge.

**How they move.** Each plays the animation supplied for it, because the owner
asked for those and not for ours alone. The files are 180 to 460px wide and would
blur at this size, so `scripts/make-loops.py` reads the motion out of each one and
gives it to the full picture: the surf, sky and grids are pulled the same way, and
birds, petals and sparks are laid over. The result is a silent video about as heavy
as the file it came from, 30 to 400 kB. `src/lib/ink-gl.js` plays it in a small
WebGL2 shader, which also carries the lens and the other two views.

A few of the animations leave most of the picture at rest. For those
`scripts/make-prints.mjs` paints a mask beside the still, and the shader adds to
the loop: red travels (water, cloud), green sways (branches), blue breathes
(light). Anything outside the mask is still, so a rock never wobbles. The shore
and the fourteen pictures added on 28 December 2026 came without an animation and
have only their masks: the surf and the code move, and the people stand still. The cat's loop is cut out of its background.

The stills are 427 to 736px wide and are drawn larger than that, so the shader
also sharpens them. Breathing works in square cells that can show their edges,
so blue stays off flat skies and never crosses a single glowing thing: the pine's
moon once lost a slice to a cell boundary.

**Print, Pixels, Wireframe.** The three controls under the home print redraw the
same picture. The pointer carries a small lens of the next state. These are the
only controls on it, set as plain text with an underline; there is no panel.

**All of them.** Every picture that is at least half in view moves, prints,
drawings and recordings alike. It used to be one at a time, which read as a page of
stills. Four prints and drawings at most move at once; past that they take turns, a
loop each, and one the reader points at or presses Play on goes first. Pause stops
all of them, the cat and the recordings included. Under
`prefers-reduced-motion` nothing moves until the reader presses Play, and asking
for Pixels or Wireframe changes the picture without starting motion.

**The still is the picture.** Every print is an ordinary `<img>` in the HTML and
the canvas is laid over it once it has drawn. With no WebGL the video plays over
the still by itself. With no JavaScript or a lost context the still stays. The shader is a separate chunk, fetched when a
print is first due to move, under the 5 kB that any script fetched on demand
may weigh.

The home page's two stills are one per stock, and only the one in use is
fetched: a script in the head preloads it, since a plain preload tag cannot know
the stored stock.

## The optics

On 28 December 2026 the owner asked for light and glass to join the paper: framed
black areas with live WebGL2 pictures in them. The paper stays the ground of every
page. An optic is an aperture in it.

**Every optical effect is a measurement.** On a results page a blur, a glow or a
colour split reads as data whether it is meant to or not, so here each one is:

| optic | where | what the light means |
|---|---|---|
| `cloth` | Home, WarpPhysics | Three copies of one cloth, each in one ink, the inks adding up to white. Colour is where the copies disagree. |
| `corridor` | CUDA Blackwell Labs | Each gate is as bright, and its streaks as fast, as the measured GB/s at that size. Blur is a lens focused on one gate. |
| `mill` | Dalton Mills | Each point is drawn as its covariance: a streak after one photograph, a dot after two, a haze where none looked. |
| `water` | Home, Playground | The wave equation and one ray for each pixel. Nothing bends the prints but the slope of the water. |

What is made up is said in the caption: the mill, the pool, the mistakes in the
cloth. `scripts/make-optics.mjs` prints what each one measures at its still, and
`tests/browser/optics.spec.js` holds the page to it.

- **Black is black.** `--color-void` and light, nothing else: no lettering, reticles
  or frames inside, and no glow outside. Words and the rule stay on the paper.
- **The light is linear** until one shared soft shoulder and dither
  (`FINISH` in `src/optics/stage.js`), so twice the quantity is twice the light.
- **The still is the picture** here too, taken from the same program at 16 by 9.
  Other shapes are cut from that frame, never recomposed, so the canvas lands on it.
- **Reduced motion** shows the still. Moving the rule draws that value and holds it.
- **One canvas each, and only while it is seen.** They share the four turns with the
  prints and drawings. A card that cannot keep up draws fewer pixels.
- **The unseen part of the mill is blue.** It was red like the drawing's, and a mill
  that burnt in life looked as if it were on fire.

## The toys

Playground runs three ideas from the projects: a distance-5 surface code with an
exact matching decoder, Burgers' equation, and a 2-opt tour. Each is computed in
the page, says what it leaves out, and links to the project it comes from.
`tests/surface.test.js` checks the claim the first one makes: every one- and
two-qubit error is corrected, and a row of three is not. It left the home page
on 28 December 2026, when the cloth took its place.

## The Kanagawa plate

The plate beside the short story on the home page makes itself while it is well on
screen, stays finished for five seconds, and does it again. The print goes down a block at a time, the
pixels light red, green, then blue, and the wireframe is traced before its cells
fill. After that it has the same rule, Play and sentences as any drawing.

`src/lib/press.js` builds it from the finished photograph and one small plan
that `scripts/make-plate.mjs` read out of it, so its last frame is the picture,
pixel for pixel. With no WebGL2, no JavaScript or a slow graphics card, the still
is there from the start and the button is disabled.

## Drawings that draw themselves

Every method figure is a small program in `src/kinetic/scenes`: it is given a
sheet of paper and a time, and draws that moment. They replaced a set of looping
GIFs and generated illustrations. A program is sharp at any size, prints on both
stocks, can be stopped and dragged, says what it is doing in words, and can be
checked: where a figure shows a quantity it computes it from its definition.

- **They are prints, not diagrams in boxes.** One large subject, a mass of solid
  ink, pencil before ink, one seal. `src/kinetic/README.md` has the rules.
- **Every step can be read.** Under a figure runs one sentence for each step, and
  a step too short for its sentence is slowed until it is not (`pace.js`:
  seventeen letters a second). No step is ever hurried.
- **The still is the picture.** The build prints each drawing's still from the
  same program, once per stock, and the live canvas is laid over it. Without
  JavaScript, or under reduced motion, the still is the whole figure.
- **A live figure hangs straight.** It has a rule to drag and sentences to read,
  so it takes the fastener and the offset edge of a pinned figure, not the tilt.
- **Small ones lose their lettering.** Among the selected work and on the wall, a drawing
  drops the words nobody could read at that size and carries heavier lines.

**The studio** (`/studio`, and `/studio/<id>` for each) is one drawing on a
bench. Its numbers can be turned, and a frame or a film of it can be taken away
on either stock and in five shapes. Everything it hands over in a shape other
than the bare figure has the caption, the scope and the name printed on it, so a
picture that leaves the site takes its evidence with it.

**The wall** is all of them as postcards, on the studio page. It used to hang at
home as well, where it was larger than the work it illustrated. They
hold still until pointed at, and then follow the pointer from first moment to
last. Its columns are 6, 5, 3 and 2.

The Tools page used to print one drawing's program for the reader to rewrite. It
went on 28 December 2026, with every other line about how the site is made.

**Films** are rendered from the same programs by `video/`. A film leaves the site
without the page that explains it, so every excerpt carries its scope too.

**Share cards.** The picture a link carries is printed by the build: the page's
own figure, its name and its address, 1200 by 630.

## Weight

`scripts/check-budget.mjs` fails the build over any of these, all gzipped.

| what | budget |
|---|---|
| scripts every page loads | 100 kB |
| each script fetched on demand | 5 kB |
| the stylesheet | 10 kB |
| each printed still | 20 kB |

The home page and the case studies are in the first of those, since people land
on them. The words of a project are not: each project's text is Markdown, printed
into its page and fetched as JSON when a reader navigates, so the catalogue can
grow without the budget moving. Every other page is fetched when it is wanted (`src/lib/pages.js`), and
so is each drawing, the shaders, the studio's exporter and the Tools compiler.

## Figures

A case-study figure is an untrimmed
block whose padding is the paper margin, a hairline around the sheet, a
`Fig. 1` label, a caption in the plate's register, and one kento mark in the
margin. It sits **after** the prose, not above the title — the design
deliberately cut hero imagery, and a figure below the text reads as evidence
for what was just claimed rather than as decoration above it.

Every figure states its own scope, in the same voice as `.scope` but quieter,
because it qualifies one image rather than the whole project. This is enforced
by `tests/link-health.test.js`, along with dimensions (so nothing shifts), alt
text, and a 700 kB cap per asset.

There are two kinds. A **drawing** says in its scope whether it is computed or a
schematic. A **recording** is material from the project itself: the Doom and Ant
rollouts, the surgical diagnostic, the pothole frames, the write-ups' own charts.
Recordings that move are loops with still posters. Reduced-motion mode swaps each
for its poster inside the same `<picture>`, so the alt text survives and the loop
is never fetched on its own, and a square play chip starts it on demand.

The surgical figure is a looping WebP, because a GIF's palette turned the
endoscope frames blotchy. The recorder's on-screen text is blacked out in it, as
it must be in any clinical capture. It stays in its case study: the home page
shows that paper's drawing instead, since somebody's body is not to be shown to
people scrolling past. Other recorded material may stand on the home page, as a
still.

`media/README.md` has the shape of the `figure:` field, the encode notes,
and — usefully — a list of which images in `media/` are *not* real evidence.

## Light and dark stocks

The owner chose two stocks after seeing the print on washi: light washi and
dark indigo-black. Dark is a separately inked surface, not `filter: invert()`
or a cyan-on-black dashboard. The print and figure images retain their own
colours. The same engraving sits outside the reading column on both stocks;
it is decorative and is not downloaded from the reference images.

The initial stock follows the operating-system preference. A labelled switch
in the nav stores an explicit choice in local storage and carries it between
routes and reloads. The stock is set before the page paints so prerendered
content does not flash the wrong colour. Each stock sets its own
`color-scheme`, including native scrollbars and disclosure markers. On the
narrowest phones the nav splits into a wordmark line and a links line.

Dark stock: background `#101b2b`, raised sheet `#1a2938`, deep ground
`#192333`, text `#efe9dc`, secondary text `#b9c0d0`, accent `#f28d76`.
Text clears 12:1 against the raised sheet; secondary text clears 8:1.
The raised sheet and the ink are tokens, never a CSS inversion of the image.

## The bloom

Added on 28 December 2026, at the owner's request, after Google's Neural
Expressive style. Three round glows, far out of focus, drift behind every page:
two blues from the top right and an ember from the bottom right. They are fixed to
the window and outlive the page, so a link does not start them again.

- They are radial gradients that only ever change their transform. There is no
  `filter`, no canvas and no script but the Pause switch.
- On the light stock they are tints of ink, and on the dark one they are light, so
  each has its own strengths, and the dark blues are brighter.
- The strengths are as high as reading allows. `tests/browser/bloom.spec.js` puts
  every glow at the start, middle and end of its way, in all 27 combinations, and
  the worst pixel must still give muted ink and the seal 4.5:1, and ink 7:1.
- Pause and reduced motion hold them still.

## Interior atmosphere

Interior pages carry four layers inside `.atmo`, in this order: wash →
fibre → engraving/motif → grain. `.atmo` stays z-index 0 under
`.print__body` (z-index 1): grain is fibre in the sheet, ink prints on top.

Fibre is a kozo tile (`kozo-fibre.svg`) in two sizes (640px and 448px, the
second offset 233px/151px) so the repeat never lines up down a long page.
Absolute, like the grain, because it is the paper and scrolls with it.
Printed in the stock's own ink (`background: var(--color-ink)` with the SVG
as a mask) at 0.07 on light, 0.065 on dark. No new token, no blur, glow or
shadow.

The fibre is clipped out of the sheet — `clip-path: polygon(evenodd, …)` on
`--page-measure`, the edge the kento marks declare — so it lives only in the
margins. Without the clip, a fibre core under a glyph moved the worst-pixel
contrast of muted ink from 5.02 to 4.55:1 on light and from 7.45 to 6.55:1 on
dark. That is still above AA, but it is a change, and the brief says contrast
must not change. With the clip, the page measures identical to the unfibred
site: light 10.15 / 5.02, dark 11.23 / 7.45 (ink / muted, worst background
pixel in the 640×840 column at 1440×900, text hidden). The clip follows
`--page-measure`, so Work (58rem) clips wider. Below the measure there is no
margin, so phones get no fibre; fibre is also `display: none` below 900px,
with the motif.

Motifs share one box (`min(29vw, 25rem)`, fixed, right, top 5rem, height
`100dvh − 5rem`), one ink (`var(--color-ink)`) and one opacity (0.075 light,
0.12 dark) — except the lattice, which sits at 0.10 on dark. Its hatched Z
faces carry more ink per pixel than the line motifs, and matched their weight
slightly lower. The wave is the default, and marks graphics and systems;
`motif="film"` is a cut strip of five frames with the
endoscope's circular field stop in each, for AI and robotics; `motif="lattice"` is
a distance-5 rotated surface code — data qubits on the vertices, Z plaquettes
hatched, X open, weight-2 boundary half-discs with the checkerboard continued
outward — for quantum computing. A case study hangs its subject's motif. Same technique as the wave throughout:
white-on-transparent SVG as a mask over ink, square caps and joins, no new
colour tokens. Hidden below 900px, where there is no margin to hang them in.

The engraving is clipped out of the sheet by the fibre's polygon, so it never
sits under the reading column or the subject labels. Before the clip, the
engraving on Work (58rem) at 1440px overlapped the sheet by 144px and painted
3,877 sheet pixels; the lane labels sat inside that overlap. Now it paints none
of the sheet at 1440px or 1100px. The box is fixed to the viewport, so the clip
is measured from its right edge rather than as a percentage of its own width.
On a viewport narrower than the sheet it is clipped entirely, because there is
no margin for it. At 920px that leaves 15 pixels on the box's left edge, each
one 8-bit level off the hidden value: the box starts on a fractional pixel, so
its anti-aliased edge shows through the clip. That is the expected outcome, not
a visible engraving. Opacity and ink are
unchanged. Contrast cannot drop: the engraving is dark ink under dark text, so
removing it from under the text only lightens the ground, and the floors in
`tests/tokens.test.js` still hold on the accessibility pages.

## Page transitions

A 240ms opacity fade on the page body only — not the nav, which is fixed
architecture the visitor walks through rather than something that reappears on
every hop. `prefers-reduced-motion` removes it. There is no smooth scrolling:
the only in-page anchor is the skip link, and animating a skip link
desynchronises focus from scroll position.

Back returns to the place the reader left, so a trip from the Work list into a
project does not lose their row. A followed link starts at the top.

## Focus

The global ring is `2px solid var(--color-seal)` at a 3px offset.

No link sits on top of a picture, so the ring always falls on paper of a known
colour. The old home plate had three lanes over the painting and needed a double
rule of its own; both went with it.

## Headings

Each page carries one `h1`. `.print__title` (a project, on `/work/<slug>`) is
`--step-4`, and the name on the home page is the largest type on the site.

## Phones

At 899px and below the print moves above the text, so a picture and the name are
both on the first screen, down to 320×568. At 720px the nav stops following the
reader down the page, because two rows are too much of a small window to hold. There it also takes two lines: the
wordmark, then the links. IBM Plex Sans has a metric-matched fallback for the
same reason the serif does: the wider system sans wrapped those links to a third
line until the font arrived, and pushed the page down.

## Old addresses

`/academic` and `/persona/<handle>` still work. Each is a real prerendered page
that shows its replacement (Research, or Work filtered by subject), names that
page as canonical, and stays out of the sitemap.

## Pinned figures and the gallery

Two directions from the pinned-figure prototypes, both built from the shipped
tokens — no new colour, radius, easing or font. Case-study figures are pinned
to the sheet rather than hung in it; `/figures` gathers them as overlapping
pinned cards with three redrawn studies.

### The pinned-figure treatment

Each figure keeps its block, sheet, caption slip and scope line, and gains a
fastener and, unless it is a live drawing, a tilt:

- **Alternating rotation**, odd figures −1.4deg, even figures +1.2deg. Within
  ±1–2deg the caption baseline still reads straight.
- **One fastener**, alternating with the tilt: a tape strip (5.5rem × 1.1rem
  of `--color-washi-deep` with a hairline border) or a square pin (a 10px
  square of `--color-ink`). It sits on the card's top edge only, so it can
  never cover a caption or a scope line.
- **A hard offset edge**, `6px 6px 0 var(--color-rule)` with zero blur.
- **At 640px and below the rotation is off.** The tape and pin stay, smaller,
  and the offset drops to 3px — a phone column has no room for a tilt, but
  the card should still read as pinned rather than hung.

The rule this bends is *everything square, hung straight, never a shadow*.
The tilt is decorative and capped at 2deg, off where the column is narrowest;
the offset is a zero-blur hard edge in the rule colour, a print mark rather
than a light source — blur it by one pixel and it becomes the elevation the
system refuses. The fasteners carry no text, so the contrast floors are
untouched. `tests/browser/figures.spec.js` holds the tilt, the fastener, the
offset and the 640px fence.

### The gallery (`/figures`)

Six case-study cards, staggered and overlapping, each a live drawing or, for
a recording, its poster (never a loop mid-frame), and each keeping its
caption and scope line word for word, with a link back to its case study.
Overlap may touch card edges only: no caption or scope line sits under
another card, which `tests/browser/figures.spec.js` asserts with bounding
boxes rather than by eye. Below the narrow breakpoint the cards stack in one
column with no overlap and no tilt.

Three study cards join them: a spiral tunnel, a field of wave lines and a
circuit tree, each redrawn from a reference picture as a drawing like the rest.
Each is called a drawing exercise.

The rule this bends is *a figure sits after the prose that claims it, as
evidence*. The gallery shows figures with no prose around them. It is allowed
for the same reason a collection is: every card keeps the caption and scope
it carries at home, and the card points back to the case study that earns
them — a second path to the same figures, not a replacement. The studies
could be mistaken for results at a glance, which is why their scope lines say
plainly what they are.

## Open

Decisions not yet made, kept here so they are not mistaken for defects.

**Credits for the prints.** The pictures were collected by the owner, who
approved the use of the first twenty on 24 December 2026, added the shore on the
26th, and approved fourteen more on the 28th. Their artists are not
identified, so nothing on the site names one. The shore is the owner's own, and
needs no credit. If an artist turns up for another,
credit them, or replace the picture: change its file, its line in
`scripts/make-prints.mjs` and its entry in `src/data/prints.js`.

**Not open:** `--color-seal-bright`. It is decorative on exactly one
`aria-hidden` element; the tests hold it there. On the white stock it is below
AA against the paper, so it must not carry real text.
