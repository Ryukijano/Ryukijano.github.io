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
  how they got here; one thing to play with; recent writing; how to reach them.
  How the site and its pictures were made is not on the site at all: it is in this
  repository. A caption says what a figure shows and, where it could be mistaken
  for a result, that it is an illustration. `tests/voice.test.js` reads every page.
- **A first visit is about a minute.** The reader it is planned for works in machine
  learning, for science or robotics, which is an assumption. What they should leave with
  is the owner's own answer, given on 29 December 2026: "a mix of understanding my
  strengths and understanding me a person". So there is no pitch. Such a reader asks
  what this person works on, whether it is real, which part was theirs, who they are,
  and how to write to them. Each selected project says whose work it was and links to
  the paper or the code, and a project's page puts the result, the part and the links
  before the long text. They used to stand five to eight screens down. How to write to
  them, and where the interest came from, are under the name on Home. The story follows
  the selected work directly. Five projects have a picture there and four more have a
  line each. A project says "my part" only where the repository or the paper supports
  it.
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
seal is the only accent, and a framed figure has its *kento* registration
mark in the paper margin, off the art, the way a real block print does. The sheet
itself is plain.

The light stock stays washi. The dark stock answers the owner's request for a
night setting: indigo-black paper, warm ink, and the same single vermilion seal.
Neither uses a shadow. Light is the one soft thing here: see *The lamp*.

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
cannot quietly enter the scale. `--step-6` to `--step-8` continue it for one use,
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
- `--nav-measure: 82rem` — the bar, on every page. It does not follow
  the page's own width, or the links would move sideways between routes.

## The checklist

On 26 December 2026 the owner asked for the pages to follow Google's
[gemini-frontend-design](https://github.com/google-gemini/demolab/tree/main/skills/gemini-frontend-design)
skill. What it changed: the labels above headings went, and the boxes round them;
three text sizes went; the opening holds one sentence and one link; the name grew; the home page's numbers no longer outrank its
headings; and copy that talked about the site's own pictures was cut.

What it did not change, because the owner had already chosen it: the washi and
vermilion palette, the serif with a sans, and Mono inside drawings and code.

On 29 December the owner asked for the pictures on top, right across the page,
and not at the side. The two on Home are 563 px wide, so a large screen shows them
enlarged about two and a half times and a little soft. Larger originals would
sharpen them. `focus` in `src/data/prints.js` says which part is kept.

## Space

Six tokens on a 1.6 ratio (`--space-1` 0.25rem … `--space-6` 3.2rem), which
rhymes with the type scale. Before them there were twenty ad-hoc values and
three different section separations on the same page.

## The moving prints

Thirty-five supplied pictures run through the site: thirty-four moving prints and
the cat. They are the furniture of the pages, not a gallery. No caption ties one to
a piece of research, and **a print is never evidence**: figures and results live
in the project record and carry a scope line; prints carry only alt text.

**Where they hang.** Pages open on a print that runs right across the top,
with the name on the paper below it. Home has
the coastal cove on washi and the moonlit pine on indigo. Three more stand in the
water further down (see *The optics*). The essay ends on the figure at a beige
computer in a meadow. On Work each year opens on
its own. Research, Playground, Writing, Tools and About open on one each, and so does the
page for a wrong address. The cat sleeps on the footer's ledge.

**On a project's page.** Twenty of the thirty-three projects open on a print that shows
what the work is about: lines of rolling stock for memory bandwidth, a sky with pieces
missing for a model that predicts what is hidden, a skater on lines of equal height for
an energy search (`PROJECT_PRINTS` in `src/data/prints.js`). The page does not explain the
match, and the print is no more evidence there than anywhere else. The other thirteen
have no honest match and open on plain paper, and work about patients, a fire or a sick
child is not given a print at all. Until 29 December 2026 a formula hung an
arbitrary one at the foot of every project, and a sunset closed the surgical paper.

**How they move.** Every print plays a loop, and a reader should see at a glance
that it moves: at some point in it at least a twentieth of the picture has changed,
which `tests/link-health.test.js` measures. Nineteen came with an animation, 180 to
460px wide. `scripts/make-loops.py` reads the motion out of each one and gives it to
the full picture: the surf, sky and grids are pulled the same way, and birds, petals
and sparks are laid over. Fifteen came without one, and in eleven of the nineteen
only something small moved. In the two on Home everything did, the sword and the boats too. For those `scripts/make-motion.py` moves the picture
itself, the way what it shows would move: water ripples, clouds drift, trains follow
their lines, flowers sway. The result is a silent video of two to eight seconds and
under a megabyte.

`src/lib/ink-gl.js` plays it in a small WebGL2 shader, which also carries the lens
and the other two views. A mask from `scripts/make-prints.mjs` adds a little that
never repeats: green sways, blue breathes. The cat's loop is cut out of its
background.

A phone saving power refuses to play video by itself, and an app's own window may say yes
and show nothing. Both do move an image, so then
a small animated one (`scripts/make-small-loops.sh`) is fetched and laid over the still.

The stills are 427 to 1200px wide and are drawn larger than that, so the shader
also sharpens them. Breathing works in square cells that can show their edges,
so blue stays off flat skies and never crosses a single glowing thing: the pine's
moon once lost a slice to a cell boundary.

**Print, Pixels, Wireframe.** The three controls under the home print redraw the
same picture. The pointer carries a small lens of the next state. These are the
only controls on it, set as plain text with an underline; there is no panel.

**All of them.** Every picture with a sixth of it in view moves, prints,
drawings and recordings alike. It used to be one at a time, and then only those half in
view, and both read as a page of stills. Six prints and drawings at most move at once; past that they take turns, a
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

The first time the plate beside the short story on the home page is seen, it is
made in front of the reader, and then it rolls by itself like every other picture.
The bare paper is laid a screen ahead, so nothing changes under their eyes, and a
making they scrolled past starts again when they come back. Once they have seen it
through, or touched it, it only rolls. One swell passes under all three thirds: the print goes round as water in
a swell does, the pixels stay on their grid and hand their colours on, and the
wires bend with a light running along them. `scripts/make-wave.py` makes the film
from the photograph. Its first frame is the still, so it can start over it unseen,
and it gathers speed over the first second, since the picture it takes over from is
at rest.

Play shows it being made again. The print goes down a block at a time, the
pixels light red, green, then blue, and the wireframe is traced before its cells
fill. Then it rolls again. It has the same rule and sentences as any drawing.

`src/lib/press.js` builds it from the finished photograph and one small plan
that `scripts/make-plate.mjs` read out of it, so its last frame is the picture,
pixel for pixel. With no WebGL2 it still
rolls and the button is disabled. With no JavaScript the still is there.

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
last. Its columns are 4, and 2 on a phone, so that thirty-two leave no row short.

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
colours.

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

## The lamp

The paper is plain. On 29 December 2026 the owner turned down round glows, drawn
fibres and a tear in the sheet, one after another, so there is no fibre, grain,
engraving or registration tick on a page. What there is instead is light, and the owner
judged its two halves differently. The colour on the paper was "really amazing". The
edge it came from, a white-hot line with bright runs racing along it, was "too much
flashy, like selling a product". A first correction quietened both, and the owner asked
where the colour had gone. So they are two things now, and are tuned apart:

- **The colour on the paper is generous.** Up to five hues, found in the picture and laid
  in the order it has them (`SPILL` in `src/lib/lamp.js`, picked by eye; an average of the
  pixels is mud), reach some two hundred pixels into the page. A page without a picture
  has the site's indigo, with rose and lamplight in it.
- **It moves, and is seen to.** The hues lean to and fro and reach further in one place
  and then another, in cycles of sixteen to thirty seconds. In a tenth of a second nothing
  jumps; in eight, a reader who looks can tell. Tests hold both.
- **The edge is calm.** A pixel and a half of lamplight that only breathes, with a little
  warmth close under it. It is never white, nothing travels along it, nothing follows the
  pointer and nothing flares on arrival. Tanizaki's word for the difference is lustre
  against shine.
- **Words come first.** The light may change the paper's colour freely and its lightness
  only so far: `DIMMEST` and `BRIGHTEST` are the relative luminances at which the page's
  own inks still read at 4.5:1. On light
  paper every hue is also brought to one strength (`DEPTH`), because yellow and blue are
  not equally loud and leaves soon turn to neon. Turning the colour up can never cost a
  reader a line.

One light at a time, in one of three places:

- **Below a picture that runs across the page** (`foot`): the openings, the year
  pictures on Work, the water on Home. A little of it lies on the picture's foot.
- **From the top of a page without a picture** (`top`). The site bar is clear while the page
  stands at its top, and paper once text goes under it. While it is clear the current
  page is marked by its line and not in red, which cannot be read on every part of the
  light.
- **Behind one framed picture** (`round`): the first of the selected work on Home, and
  nothing else. A lamp stands behind its upper edge, so the lower one is nearly dark.
  Seven glowing frames made a shop window.

- `src/lib/lamp.js` draws every light with one WebGL2 context and copies each to its
  own canvas, because a browser allows only so many contexts and the prints need
  theirs. Each scrolls with the page, and runs only while it is seen. Without WebGL2 or
  script the page is plain paper.
- No text ever moves, blurs or fades with it.
- `tests/browser/lamp.spec.js` reads every line of text over every light on twelve
  pages, on a desktop and a phone, in light and dark, at twenty moments of its
  drift. The worst pixel must give 4.5:1, or 3:1 for large
  type. What stands close under a picture is in full ink for that reason.
- Pause and reduced motion hold one quiet frame.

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
