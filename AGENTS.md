# ryukijano.github.io — agent guide

The personal site of Gyanateet Dutta. React 19, Vite 7, Tailwind 4, deployed
as a static GitHub Pages user site. Routing is hand-rolled
(`src/lib/navigation.js`) — there is no router dependency. The front page, `/`, is
a document of its own without React: `front.html` and `src/front/`. So is `/music`:
`music.html` and `src/music/page.js`. The home page is `/home`.

## Read these first

| file | what it is |
|---|---|
| `redesign/editorial-revision.md` | what the site is about, what each page is for, the voice, and where the facts come from |
| `DESIGN.md` | the decision log: two stocks, contrast, type, accent and theme behaviour |
| `.opencode/skills/paper-ink/SKILL.md` | the working rules for building a page in this system |
| `.opencode/skills/paper-ink/references/route-shapes.md` | markup and rules for the notes, workbench, collection and ledger shapes |
| `src/index.css` | the entire design system, one file |

`DESIGN.md` records **why** each number is what it is, and
`tests/tokens.test.js` asserts several of those decisions. If a test goes red,
`DESIGN.md` says whether the decision was deliberate. Never tune a value to
make a test pass.

## The short version

The work is the subject, the artwork is the expression, the website is the
medium. Write about systems, problems and results, never about pictures, paper
or ink, and never about the site.

The site is a print on washi paper. Reflected light, never emitted. Eight ink
tokens per stock, one accent, everything square, no texture on the paper. The owner requested light washi and dark indigo stocks. Three
families: Source Serif 4 for anything readable, IBM Plex Sans for interface
chrome at weight 400 only, IBM Plex Mono for code
and the lettering in drawings. Labels are sentences, never capitals, and never above
a heading. `DESIGN.md`, *The checklist*, has the rest.

Every claim carries its scope in the next sentence. Every project, note and
figure states what its result rests on. That restraint is the personality.

## Layout

```
src/
  data/          portfolio.js, selected.js, directions.js, writing.js, about.js, publications.js, … — all the content
  content/       long-form case studies; short/ for the other projects, notes/ for essays
  kinetic/       the drawings: one program each in scenes/, and what runs, prints and films them
  lib/           navigation, pages, usePath, Link, routeMeta, motion, ink-gl and press (shaders), sims, surface
  pages/         Home, Work, CaseStudy, Research, Playground, Tools, Writing, About, Feed, …
  components/    SiteNav, SiteFooter, Print, Plate, Drawing, Figure, SurfaceCode, …
  front/         the front page: two arms and seven things (DESIGN.md, *The front page*)
  xray/          the robot on the Xraybot page (DESIGN.md, *The robot on the Xraybot page*)
  music/         the track, what plays it, and the page at /music (DESIGN.md, *The music by itself*)
  index.css      the design system of every other page, one file
scripts/
  prerender.mjs      renders every route to a real HTML file
  print-stills.mjs   prints the still of every drawing, on both stocks
  print-cards.mjs    prints the picture each shared link carries
  make-front-card.mjs  takes the one of the front page
  make-music-card.mjs  lays the one of /music
  make-xray.mjs      takes the stills of the robot on the Xraybot page
  through.mjs        opens a page out of the thing on the front page, and closes it again
  look.mjs           a contact sheet of one drawing, to look at while making it
  make-prints.mjs    cuts the moving prints and their motion masks
  make-loops.py      rebuilds the supplied animations at the size of the prints
  make-plate.mjs     cuts the plan the Kanagawa plate builds itself from
  make-wave.py       makes the film of the Kanagawa plate rolling
  make-memory.mjs    lays the prints the memory in the playground holds on one sheet
  check-budget.mjs   fails the build on bloat or unreferenced assets
  gateway/           finds other people's work for the feed, and the desk where the owner ticks it
media/         source images kept out of the deploy
```

## Adding a project, an article or a direction

A project is an entry in `src/data/portfolio.js` with a `kind` (see `KINDS`), a
`desc` of a sentence or two, a `note` that says what the result rests on, and at
least one figure. Its text is Markdown: `src/content/short/<slug>.md` for a
paragraph or two, or a long-form case study, never both. The slug is made from
the title. An article published elsewhere is an entry in `src/data/writing.js`, a
line of work an entry in `src/data/directions.js`, and the home page's picks are
`src/data/selected.js`; an odd number of picks fills the grid.

A project also gets a card in the feed, `src/data/feed.js`: one thing to look at, a
title that says what is interesting about it, and at most three short sentences.
Anything that is no project here, such as a model on another site, gets its card in
`src/data/others.js` and its place in `feed.js`.

## Other people's work

The feed also shows films and papers by others, a few at a time. Where they may come from
is `scripts/gateway/sources.mjs`, and nothing else is a source. `.github/workflows/gateway.yml`
finds new ones on Tuesdays and Fridays and lists them in an issue; **the owner ticks what goes
in, and nobody else does**. `node scripts/gateway/run.mjs dry` prints what it would offer and
touches nothing. YouTube's channels need the secret `YOUTUBE_API_KEY`; without it the rest
goes on. To make one: in Google Cloud, switch on "YouTube Data API v3", make an API key that
is limited to it, and add it on GitHub under Settings, Secrets and variables, Actions. The
branch `gateway` holds everything the owner has ticked and refused, and must not be deleted.
If ticks stop working, look under Actions, Gateway, for "Enable workflow": GitHub may switch
it off when nothing has been pushed for sixty days. Every title it brings is somebody else's text: never run it, never put it in a page
as markup. Real players refuse the address `127.0.0.1`, so look at them on `localhost`.

## Writing a long-form case study

Write `src/content/<project-slug>.md` in plain Markdown and add the slug to
`src/content/index.js`. A line `<!-- figure 2 -->` places the project's second
figure at that point; figures you do not place follow the article. The build
puts the article into the prerendered page and writes
`dist/content/<slug>.json` for client-side navigation, so prose never enters
the JS bundle. Same rules as everywhere: British English, first person, and
every number traceable to a source, with its scope in the next sentence.

## Writing a note

A note is `/notes/<slug>`: the prose in `src/content/notes/<slug>.md`, the
slug in `NOTE_ARTICLES` in `src/content/index.js`, and its title, standfirst,
date and scope line in `src/data/notes.js`. The page is the
note shape in `route-shapes.md`; the build writes `dist/notes/<slug>.html`
and `dist/content/notes/<slug>.json`, and adds it to the sitemap. Notes take
no figures. Internal links in the Markdown navigate in-app; external ones open
with `rel="noopener noreferrer"`.

## Drawing a figure

Read `src/kinetic/README.md`. A drawing is one file in `src/kinetic/scenes/` and
one entry in `src/data/drawings.js` (name, alt, caption, scope), shown with
`drawing('<id>')` in a project's `figure` or `figures`. Look at it with
`node scripts/look.mjs <id>` on both stocks before calling it done. The build
prints its stills and share card.

## Commands

```sh
npm install
npm run dev          # localhost:5173
npm run video        # Remotion Studio, from video/ (npm install there first)
npm test             # design tokens, link health, drawings, surface code, assets
npm run build        # client build, SSR build, prerender, budget check
npm run lint
npx playwright test  # layout, motion and accessibility across twelve viewports
```

`npm run build` must come before `npm test` in CI, because the link-health
test asserts against `dist/`.

`video/` is a separate Remotion 4.0.539 project that films the drawings; see
`video/README.md`. It imports from `src/kinetic`, never the other way round, so
it never enters the GitHub Pages bundle. Install
its dependencies with `npm install --prefix video` before `npm run video`.
Remotion agent skills live in `.agents/skills/`.

## House rules for agents

- Content goes in `src/data/` or `src/content/`, never inline in a component.
- The decorative prints are never evidence. No caption ties one to research. The memory
  in the playground holds them as data, and that is all it says of them.
- A drawing that shows a quantity computes it. One that does not says it is a
  schematic, and invents nothing that looks like a result.
- Use one name, Gyanateet Dutta. File work by subject, not by handle.
- Use the existing classes. A new one needs a reason that is not "this page is
  different".
- No new colour, radius, easing or font family. If you need one, it is a
  `DESIGN.md` change first and a code change second.
- Prerendering is a correctness fix, not an optimisation: GitHub Pages has no
  rewrites, so deep links have to be real files or they return the wrong
  status to crawlers and unfurlers.
- Do not add analytics, a cookie banner, or an icon set. Keep the existing
  light/dark stock switch legible and keyboard accessible.
