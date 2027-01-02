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
  the selected work directly. Seven projects have a picture there and three more have a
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

A print hung on washi paper. The paper is the ground, the ink is one colour and the
seal is the only accent. The sheet itself is plain, and so is everything on it:
nothing is framed, fastened or tilted.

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

- `--measure: 40rem` — the longest line of a paragraph on a full-width page.
- `--measure-read: 34rem` — the column of a project or a note. The title, the
  facts under it, the text, the tables and a figure all end on its right edge.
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
sharpen them. `focus` in `src/data/prints.js` says which part is kept. The picture on
Home gives way to the words: its height is what the window has left once the name, the
sentence and both links under it have room, so the first screen says who this is and how
to write to them without a scroll, on a phone and on a laptop.

## Space

Six tokens on a 1.6 ratio (`--space-1` 0.25rem … `--space-6` 3.2rem), which
rhymes with the type scale. Before them there were twenty ad-hoc values and
three different section separations on the same page.

## The moving prints

Thirty-eight supplied pictures run through the site: thirty-seven moving prints and
the cat. They are the furniture of the pages, not a gallery. No caption ties one to
a piece of research, and **a print is never evidence**: figures and results live
in the project record and carry a scope line; prints carry only alt text.

**Where they hang.** Pages open on a print that runs right across the top,
with the name on the paper below it. Home has
the coastal cove on washi and the moonlit pine on indigo. All thirty-eight stand in the
water further down, three at a time (see *The optics*): a strip across a page shows a
fifth of a tall picture, and there most of it can be seen. The two widest stand across
all three places. The essay ends on the figure at a beige
computer in a meadow. On Work each year opens on
its own. Research, Playground, Writing, Tools and About open on one each, and so does the
page for a wrong address, whose picture also parts the questions on Research from the papers. The cat sleeps on the footer's ledge.

**On a project's page.** Twenty-four of the thirty-four projects open on a print that shows
what the work is about: lines of rolling stock for memory bandwidth, a sky with pieces
missing for a model that predicts what is hidden, a skater on lines of equal height for
an energy search (`PROJECT_PRINTS` in `src/data/prints.js`). The page does not explain the
match, and the print is no more evidence there than anywhere else. The other ten
have no honest match and open on plain paper, and work about patients, a fire or a sick
child is not given a print at all. Until 29 December 2026 a formula hung an
arbitrary one at the foot of every project, and a sunset closed the surgical paper.

**How they move.** Every print plays a loop, and a reader should see at a glance
that it moves: at some point in it at least a twentieth of the picture has changed,
which `tests/link-health.test.js` measures. Nineteen came with an animation, 180 to
460px wide. `scripts/make-loops.py` reads the motion out of each one and gives it to
the full picture: the surf, sky and grids are pulled the same way, and birds, petals
and sparks are laid over. Eighteen came without one. In eleven of the nineteen only
something small moved; in the two on Home everything did, the sword and the boats too;
and the last six were over in two or three seconds, or stood still in the part a strip
shows. So `scripts/make-motion.py` moves all of the pictures themselves, the way what
they show would move: water ripples, clouds drift, trains follow their lines, flowers
sway, a street of rectangles closes up and opens again, current runs along the traces of
a circuit board, small pictures leave a hill of them and join a flock. The longer of these motions are in `scripts/motions`, one to a file. The
result is a silent video of two to eight seconds and under a megabyte.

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
view, and both read as a page of stills. Six prints and drawings at most move at once,
the largest first, which is more than any page shows on a window up to 2560 px wide. Pause stops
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
| `water` | Home, Playground | The wave equation and one ray for each pixel. Nothing bends the prints but the slope of the water. Left alone for fourteen seconds, it goes on to the next three; nine are held at a time. |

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
- **One canvas each, and only while it is seen.** They count among the six
  with the prints and drawings. A card that cannot keep up draws fewer pixels.
- **The unseen part of the mill is blue.** It was red like the drawing's, and a mill
  that burnt in life looked as if it were on fire.

## The robot on the Xraybot page

On 1 January 2027 the owner chose a big robot with a round lens for the page of his
project Xraybot. Xraybot shows what a robot policy is doing while it does it, and so does
this figure, in small: the robot is the project, not a decoration on it.

- **It computes what it seems to do.** A network of 295 parameters in the robot's head is
  told where to reach and answers with seven joint angles, and nothing else moves the arm.
  The three readings under it are of the kinds Xraybot keeps, and count every run of the
  network. Where the hand can't get to the lens the words say so.
- **It stands on the page's own paper,** in the page's ink, without a frame. Vermilion is
  what the lens is on, and nothing else.
- **Everything in it would be in a real one:** cameras, a computer with a fan, twelve cells
  in one string, motors with planetary gears, a rack and pinion in the gripper. No part of an
  arm may pass through the body or through the other arm; where it would have to, the lens
  floats (`tests/xray.test.js`).
- **Nothing is drawn while nothing moves.** A swipe up or down scrolls the page; across, or
  after a rest, it takes the lens. Two fingers enlarge the page.
- **Reduced motion** shows the still, and then each answer at once, without the way there.
- It is the one script over the budget for its kind, with a line of its own in
  `scripts/check-budget.mjs`, and is fetched on this page only, as the robot comes into view.
  After a change in `src/xray` its four stills are taken again with `scripts/make-xray.mjs`.

## The toys

Playground runs six ideas from the projects. Each is computed in the page, says what
it leaves out, and links to the project it comes from. Each is a card in the feed too.

| toy | what it is | what holds it to that |
|---|---|---|
| Paint a memory | a modern Hopfield network holding 36 prints | the energy falls at every step, and each opening wipe ends on one print |
| Fool the decoder | a distance-5 surface code with an exact matching decoder | every one- and two-qubit error is corrected, and a row of three is not |
| Pay a driver | a car trained by the cross-entropy method on the reward chosen | paid only to stay near the middle, it parks |
| Break a wave | Burgers' equation | |
| Factor 143 | the powers of 2, modulo 143, woven in rows | the repeat is 60, and the factors stand either side of what is left half way |
| Untangle a route | a 2-opt tour | |

`tests/toys.test.js` and `tests/surface.test.js` check those claims. The decoder left
the home page on 28 December 2026, when the cloth took its place.

- **What a toy says is read off what it did.** No outcome is written in. The driver
  may take to circling on the spot or drive the wrong way round, and the line under
  it says which. The best cars of earlier rounds stay among the eight that are copied, so
  the one shown at the end is one the training kept, and not a lucky first try. The words say *settled on*, since now and then the memory ends on a
  print that was not the nearest.
- **The memory blends prints into one another for a moment**, which nothing else on the
  site does. The owner agreed to it on 31 December 2026. It holds small copies, on one
  sheet cut by `scripts/make-memory.mjs`; once it has settled, the print itself takes over and
  moves. The credited print is not among them. This is the one place where the prints
  are data, and it still says nothing about what they mean.
- **A thumb can always scroll past.** A canvas that is dragged takes hold of a finger only
  once it goes sideways (`src/lib/useDrag.js`).
- **Each stands finished where motion is off**, and answers at once when it is asked for more.

## The front page

The owner asked on 1 January 2027 for a page met before the home page: clean, led by its
design, with robotics in it, leading to the rest of the site. Of four playable sketches they
chose two arms and a table. It is `front.html` and `src/front/`, at `/`; the home page moved to
`/home` unchanged.

**The things are the menu.** Seven real links in a `nav`, in the order of the site's own, each
with a thing over its name: a computer, a graphics card, a dilution refrigerator, a book, a
Newton's cradle, a game controller, a phone. Without a script, without WebGL or with motion off
it is a page of links, and nothing else has to work.

**One arm fetches, the other holds up.** The near arm takes the thing by its own grip, hands it
over in the middle, and the far arm takes it by the foot, so that nothing covers its face. It is
held up in about a second; a second press goes at once. The eye comes a fifth nearer meanwhile,
on a wide page only, because on a phone the thing already fills it.

**The page comes out of the thing.** `scripts/through.mjs` grows the next page out of the place
the thing is held at, and shrinks it into it on the way back, as a view transition between two
documents. Browsers without them open the page as they open any other. Coming back, the arms do
the same things in the other order, so one sees where it belongs.

**Anything can be picked up and thrown.** What lands anywhere else is fetched and put back. The
words are solid: nothing stays in front of the name, and the arms swing their elbows to keep off it.

**Why it is drawn live.** The arms have to answer, so there is no film. `ink.js` draws solid
shapes, then finds their edges and gives them a line of uneven weight, with hatching for shade, in
the tokens of the two stocks. At night the strokes are light, and lie on the arms more than on the
things, which must stay readable. It draws only while something moves, only where there is
something, and more coarsely on a machine that can't keep up.

**Not checked:** a real phone, a real graphics card, Safari and Firefox. Every browser it was
tried in drew with the processor.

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

The Tools page used to print one drawing's program for the reader to rewrite. It
went on 28 December 2026, with every other line about how the site is made.

**Films** are rendered from the same programs by `video/`. A film leaves the site
without the page that explains it, so its caption and scope are printed on it.

**Share cards.** The picture a link carries is printed by the build: the page's
own figure, its name and its address, 1200 by 630.

## Weight

`scripts/check-budget.mjs` fails the build over any of these, all gzipped.

| what | budget |
|---|---|
| scripts every page loads | 100 kB |
| each script fetched on demand | 5 kB |
| the stylesheet | 10.5 kB |
| the front page's script, which is its own | 32 kB |
| the front page's stylesheet | 3 kB |
| the script of `/music`, with the track | 9.5 kB |
| its stylesheet | 1.5 kB |
| each printed still | 20 kB |

The home page and the case studies are in the first of those, since people land
on them. The words of a project are not: each project's text is Markdown, printed
into its page and fetched as JSON when a reader navigates, so the catalogue can
grow without the budget moving. Every other page is fetched when it is wanted (`src/lib/pages.js`), and
so is each drawing and each shader. The front page loads none of it until a reader points at a thing.

## Figures

A figure is a picture in the text with its caption under it: `Fig. 1`, what it
shows, and its scope. There is nothing round it. A drawing is made on the page's
own paper, so it needs no edge, and a recording has a hairline to end on. It sits
**after** the prose, not above the title, where it reads as evidence for what was
just claimed.

A drawing, and a recording 800px wide or more, takes 7.5rem of the margin on each
side where there is one (1100px and up). The rest keep to the column, since they
have no pixels to spare.

Until 29 December 2026 each figure was a card pinned to the page, with a strip of
tape or a pin, a tilt and a hard offset edge. A page at `/figures` collected them,
and a *Kinetic Studio* at `/studio` hung every drawing on a wall and handed out
frames and films. The owner asked for all of it to go: it was scenery about the
figures, and the figures are there for the work. Do not bring any of it back.
`tests/browser/figures.spec.js` and `tests/link-health.test.js` hold it.

Every figure states its own scope, in the same voice as `.scope` but quieter,
because it qualifies one image rather than the whole project. This is enforced
by `tests/link-health.test.js`, along with dimensions (so nothing shifts), alt
text, and a 700 kB cap per asset.

There are two kinds. A **drawing** says in its scope whether it is computed or a
schematic. A **recording** is material from the project itself: the Doom and Ant
rollouts, the surgical diagnostic, the pothole frames, the write-ups' own charts.
Recordings that move are loops with still posters. Reduced-motion mode swaps each
for its poster inside the same `<picture>`, so the alt text survives and the loop
is never fetched on its own, and a Play button under the still starts it on demand
and stops it again.

The surgical figure is a looping WebP, because a GIF's palette turned the
endoscope frames blotchy. The recorder's on-screen text is blacked out in it, as
it must be in any clinical capture. It stays in its case study: the home page
shows that paper's drawing instead, since somebody's body is not to be shown to
people scrolling past. Other recorded material may stand on the home page, and
moves there like the rest.

`media/README.md` has the shape of the `figure:` field, the encode notes,
and — usefully — a list of which images in `media/` are *not* real evidence.

## Light and dark stocks

The owner chose two stocks after seeing the print on washi: light washi and
dark indigo-black. Dark is a separately inked surface, not `filter: invert()`
or a cyan-on-black dashboard. The print images retain their own colours. A recorded
figure is laid under the cream of the type (`.plate__sheet::after`), because a chart on
pure white is a lamp on the dark stock; its lines and labels keep their contrast.

The initial stock follows the operating-system preference. A labelled switch
in the nav stores an explicit choice in local storage and carries it between
routes and reloads. The stock is set before the page paints so prerendered
content does not flash the wrong colour. Each stock sets its own
`color-scheme`, including native scrollbars and disclosure markers. On a
phone the nav is two lines: the name with the switch beside it, and the links, which
keep to one line down to 320 px.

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

One light at a time, in one of four places:

- **Below a picture that runs across the page** (`foot`): the openings, the year
  pictures on Work, the water on Home. A little of it lies on the picture's foot.
- **From the top of a page without a picture** (`top`). The site bar is clear while the page
  stands at its top, and paper once text goes under it. While it is clear the current
  page is marked by its line and not in red, which cannot be read on every part of the
  light.
- **Behind one framed picture** (`round`): the first of the selected work on Home, and
  nothing else. A lamp stands behind its upper edge, so the lower one is nearly dark.
  Seven glowing frames made a shop window.
- **Out from both sides of the feed's card** (`room`), over the whole page, in the colours
  of the picture on it. When the card changes, one picture's colours run into the next
  one's in about a second. A phone has no room at the sides, so there it is not drawn.

- `src/lib/lamp.js` draws every light with one WebGL2 context and copies each to its
  own canvas, because a browser allows only so many contexts and the prints need
  theirs. Each scrolls with the page, and runs only while it is seen. Without WebGL2 or
  script the page is plain paper.
- No text ever moves, blurs or fades with it.
- `tests/browser/lamp.spec.js` reads every line of text over every light on fourteen
  pages, on a desktop and a phone, in light and dark, at twenty moments of its
  drift. The worst pixel must give 4.5:1, or 3:1 for large
  type. What stands close under a picture is in full ink for that reason.
- Pause and reduced motion hold one quiet frame.

## The feed

`/doomscroll` is the whole site as one long feed. A switch in the header turns it on from
any page and off again, back to the page it was turned on from. From a project it opens on
that project. It is a link with `role="switch"`, so it works without a script.

- **One card, one thing to look at.** A moving print over the whole card, or a drawing,
  a live optic or a recording on paper or black, with a title and at most three sentences.
  The words are in `src/data/feed.js`; everything else a card needs it borrows from the
  project it stands for, the line of scope under a figure included. A card that stands for
  no project here is in `src/data/others.js`, with a picture and scope of its own if it needs them.
- **A picture without words every few cards.** It is a feed of someone's work, and work
  needs somewhere to rest. They have no title and lead nowhere, so nothing is claimed by one.
- **It stays the site.** Nine to sixteen where there is room, square corners, no icons
  beyond two arrows, no counts of likes, nothing that keeps a score. The page's light
  takes the colours of the card.
- **It says when you have seen everything.** The last card gives the distance from
  the top and suggests going outside. Whoever carries on gets the same cards in another order, and
  is told so. A feed that hides its end is the part of the idea not worth copying.
- **One gesture, one card.** The cards snap, and a flick never skips one. A mouse wheel
  is stepped by `src/lib/wheel.js`, because a notch is less than half a card and the
  browser would snap back; it tells a new push from the tail of the last one. Arrow keys,
  Page keys, Space, J and K do the same and take the focus along. A slider keeps the arrow
  keys while its card is in view and gives them up when it has gone by. Under a finger it
  waits until the finger has lifted or gone sideways (`src/lib/passing.js`), so a swipe that
  starts on one turns the page and nothing else.
- **The address follows the card** (`?at=<slug>`), without adding to the history, so Back
  from a project returns to its card and a card can be sent to someone.
- **More cards are laid down only at rest**, a dozen from the end. While it scrolls, the
  browser would snap back to the card it set off from.
- Words over a picture stand on a band of night graded up from the foot of the card, which
  holds 4.5:1 on a white picture; `tests/browser/feed.spec.js` measures that, and that no card
  is taller than its place from 320×568 to a laptop. A recording stands whole on black
  and the words keep clear of it.
- In a window 760 pixels high or less, which is most laptops, the running commentary
  under a drawing is dropped before anything the card says, and a live picture loses height
  and never width. On a phone on its side, and in any window under 600 pixels high, the picture
  is on the left and the words beside it. Zoomed in on four times, the card is words, and scrolls by itself.
- **It arrives finished.** People look before they read, so a drawing stands whole for four
  seconds before it is wiped and drawn again, and the Great Wave is not made unasked.
- Someone's rare disease has no card. It has no place between Doom and a sunset.

### Other people's work in it

The owner wants the feed to lead out as well as in, and to be another one on the next visit.
So now and then a card is a film or a paper by somebody else.

- **Nobody has to read small print to see whose it is.** An outside card says "Someone else’s
  work" where the owner's cards count themselves, and the count goes on without it. The
  maker's name is the large type and the title under it is the link, which is the other way
  round on the owner's. The picture hangs on bare paper with its label under it, never over
  the card and never on black, and the coloured light beside the card goes down.
- **A film lying down gets the room there is.** The owner's cards stand nine to sixteen, and
  in one of those a wide film is a twelfth of a laptop's window. So its card is as wide as the
  window allows, and on a phone it goes from edge to edge. The buttons that turn the page
  stand clear of the widest card, so that they never move.
- **The owner leads.** Eight doors in sixty-five cards the first time round, the first after
  the card of the owner as a child, none beside a picture without words or a recording, and
  none that shows what the cards beside it are about. After that one for every three of the
  owner's, until the list runs out. The places are in `src/lib/doors.js`. The address stays on
  the owner's card before.
- **It changes by the day** and not by the visitor. Everybody gets the same order on the same
  day, what has just come in is likelier to come early, and two from one source stand apart.
  The first door never opens on the same thing two days running. Nothing comes twice in a
  visit, also for who follows a link and comes Back; that is forgotten when the page is loaded
  again, and nothing else is remembered about anybody.
- **Facts from the source and no praise.** What it is, how long, since when, and its licence or
  credit. The titles are their makers' and stay as they are. The stills are frames of the film,
  because posters shout.
- **YouTube is asked for nothing but a still until the reader presses Play**, under a sentence
  that says what that does. Then the short ones after it start by themselves, without sound,
  until Stop or until the page is loaded again; that is not stored. One player exists at a
  time, with nothing laid over it, and a slow one is left to go on trying. A paper's clip and
  NASA's play like any recording here, for up to twenty seconds from a chosen moment, and
  Pause stops them. They start by themselves on phones too, so none may have more than 10 MB
  left from where it starts. Who is asked for what is said on the About page, under Privacy.
- **A film opens on what its still promised.** Many begin with a title, and some with black.
  `start` in the list is the second it plays from. Papers' films open and close on writing, so
  the search takes the stretch where the most happens, by how many bytes each second needs.
- **A player takes the wheel and the keys with it.** A page that moves without having heard a
  wheel was moved over the player, and the push is handed to the feed as if it had heard it; a
  click on the player gives the keys back to the card, except when it has the whole screen
  (`src/components/Outside.jsx`).
- **It is laid in below the reader, at rest**, when its list has come. Without the list the
  feed is the owner's alone and nothing is missing.

The list is not part of the build, or every new film would be a deploy. `public/gateway.json`
is what the site opens with. Twice a week `.github/workflows/gateway.yml` goes round the
sources in `scripts/gateway/sources.mjs`, puts what is new into one issue, and waits: **only
what the owner ticks is shown.** The ticked list goes to `gateway.json` on the branch
`gateway`, which the live site reads. If that doesn't answer, the feed is the owner's alone:
the built list may hold something that has been taken out since, and stands in only until the
branch exists. The same desk renews what YouTube says about its films, which its rules ask
for. It lets news go after ninety days, as long as twenty-four are left, and then the oldest
when there are more than forty. A source is somewhere the owner trusts, and not whatever does
well.

### The music in it

The owner wants cool music while people scroll: one tone that Justice, Tangerine Dream and Tame
Impala could agree on. A first cut had what each is known for playing at once, and was a mess.

- **There is none until the reader asks.** "Music" stands at the top of every card beside
  "Pause", and the scripts for it are fetched at the first press. It is pale until the page can
  hear a press, which takes two seconds on a slow line. It ends with a second press, and when the
  reader leaves the feed. Nothing is remembered.
- **There is one track, and nobody chooses it.** It is one band on one tape: a kit, a bass, a
  sequence, a synth for the chords and one lead, in one key, and each of them keeps to its own
  register. Anything new has to take the place of something.
- **It goes its own way.** The parts come and go over several minutes as they would on a
  record, whether or not anybody scrolls, and the next time round is not the same.
- **The scroll opens it up.** Each card adds to one number, its energy, which sinks again while
  somebody reads. It moves the filters, the drive and the hats, over seconds, and never the
  notes: a harmony that changed with every card was most of the mess. A card turned also gets
  one soft note, in the harmony of that moment. The six small bars in the button show the
  energy, and are not a picture of the sound.
- **The page plays it itself.** There is no recording: `src/music/` holds the notes and
  the instruments, in Web Audio. So there is nothing to license or to wait for, and no third
  party hears of it. Everybody hears the same track today, and another one from the same record
  tomorrow.
- **It gives way.** A film with its sound on is heard alone, for as long as YouTube's player
  says that it is playing and not muted. A page out of sight is silent. Both stop the music's
  clock, so it goes on from where it was.
- On an iPhone it plays with the ringer off, because it was asked for, and stops whatever else
  was playing.
- `src/music/player.js` says what a piece is. Each of its files may be 5 kB gzipped, and some
  twenty-four voices may sound at once, for the sake of a phone.

## The music by itself

The owner wanted a place for the music outside the feed too, as an experience with nothing
written on it. It is `music.html`, with `src/music/page.js` and `page.css`, at `/music`, a
page of its own without React. It plays the track of the feed, by the same rules.

- **There is not a word on it.** No title, no label, no caption, no hint. What a screen reader
  needs is there and out of sight, and the test for it reads the whole page.
- **Six bars at the foot are all that lies on the pictures.** They breathe while the music
  rests, and show the sound while it plays. A tap anywhere starts it and another stops it. The
  arrow that leads away is there only while the music rests, or when the keyboard comes to it.
- **The pictures are a day.** Twenty-six of the moving prints, from a sunset through the night to
  the next afternoon, and round again without an end. One melts into the next under the finger,
  because what scrolls is empty and only says how much of each is seen.
- **A picture that doesn't fill the window lights the walls.** They carry it on as mirrors would,
  very softly, so that it has no edge. The more the scroll has opened the music, the brighter
  they are. All of that is worked out on a canvas 26 pixels long: a blur in CSS did 16
  frames a second where this does 60.
- Only the film in view plays, and five at most are kept. Where motion is off, or data is
  saved, the pictures stand still and the music plays.
- The feed and the Playground lead to it. The arrow goes back to where the reader was.

**Not checked:** a real phone, Safari and Firefox.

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

At 899px and below the text under a picture goes to one column and the picture gives up
height to it, so a picture and the name are both on the first screen, down to 320×568. At 720px the nav stops following the
reader down the page, because two rows are too much of a small window to hold. There it also takes two lines: the
name with the two switches beside it, then the links; the seal gives up its place below 420px,
and again from 721 to 820px, where all of it shares one row on a tablet held upright.
On the feed the links go as well, because the card has the screen, and the switch leads
back to them. IBM Plex Sans has a metric-matched fallback for the
same reason the serif does: the wider system sans wrapped those links to another
line until the font arrived, and pushed the page down.

## Old addresses

`/academic`, `/persona/<handle>`, `/figures` and `/studio` still work. Each is a real
prerendered page that shows what replaced it (Research, Work filtered by subject, and
for the last two Work), names that page as canonical, and stays out of the sitemap.

## Open

Decisions not yet made, kept here so they are not mistaken for defects.

**Credits for the prints.** The pictures were collected by the owner, who
approved the use of the first twenty on 24 December 2026, added the shore on the
26th, and approved fourteen more on the 28th. Their artists are not
identified, so nothing on the site names one, but for `archive`, added on the 29th: a slide
on *Unsupervised*, by Refik Anadol Studio. Its printed labels say so, so they stay in the
picture, still and unpainted, its sides are never cut off on a page, and its alt text names
the studio. The shore is the owner's own, and needs no credit. If an artist turns up for another,
credit them, or replace the picture: change its file, its line in
`scripts/make-prints.mjs` and its entry in `src/data/prints.js`.

**Not open:** `--color-seal-bright`. It is decorative on exactly one
`aria-hidden` element; the tests hold it there. On the white stock it is below
AA against the paper, so it must not carry real text.
