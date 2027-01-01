# ryukijano.github.io

The personal site of Gyanateet Dutta, who builds and studies intelligent systems:
world models and robot policies, learning from surgical video, graphics and GPU
computing, and quantum computing.

Live at **[ryukijano.github.io](https://ryukijano.github.io)**.

## What it is

A portfolio of research and engineering work, with the write-ups, papers and
articles behind it. Every project is labelled as what it is, from a peer-reviewed
paper to a course exercise. The visual system is based on a Japanese woodblock
print, on plain paper with light falling on it.

The front page is a table with seven things on it and a robot arm at each end.
Choose one and the arms fetch it, and the page it stands for opens out of it.

Work is filed under three subjects, and a project may belong to more than one:
Graphics & Systems, AI & Robotics, and Quantum Computing.

The method figures draw themselves. Each is a small program that is given a sheet
of paper and a time, and draws that moment, so the same code plays on the page,
prints its own still and is filmed by Remotion. `src/kinetic/README.md` says how to write one.

The large prints move too. A small WebGL shader animates each still, and the home
print can be redrawn as pixels or wireframe. Everything pauses, and stays still
for readers who ask for reduced motion.

Each project includes a short note about its evaluation scope or available
evidence.

## Stack

React 19, Vite 7, Tailwind 4, deployed as a static GitHub Pages user site.
Routing is hand-rolled (`src/lib/navigation.js`) — there is no router
dependency, because the site has a dozen route shapes and no dynamic data.

```
src/
  data/          portfolio.js, selected.js, directions.js, writing.js, publications.js, … — all the content
  content/       the text of every project, long or short, and the notes
  kinetic/       the drawings, and what runs, prints and films them
  optics/        the live WebGL2 pictures, and the stage they share
  lib/           navigation, pages, usePath, Link, routeMeta, motion, shaders
  pages/         Home, Work, CaseStudy, Research, Playground, Tools, …
  components/    SiteNav, SiteFooter, Print, Plate, Drawing, SurfaceCode, …
  front/         the front page, a WebGL2 drawing without libraries
  music/         the track, what plays it, and the page at /music
  index.css      the whole design system, one file
scripts/
  prerender.mjs      renders every route to a real HTML file
  print-stills.mjs   prints the still of every drawing, on both stocks
  print-cards.mjs    prints the picture each shared link carries
  make-front-card.mjs  takes the one of the front page
  make-music-card.mjs  lays the one of /music
  make-prints.mjs    cuts the moving prints and their motion masks
  make-optics.mjs    takes the stills of the WebGL pictures
  make-loops.py      rebuilds the supplied animations at the size of the prints
  make-motion.py     moves the prints, with motion_kit.py and motions/
  make-small-loops.sh  animated images for phones that refuse video
  check-budget.mjs   fails the build on bloat or unreferenced assets
media/         source images kept out of the deploy — see media/README.md
video/         Remotion project that films the drawings — see video/README.md
```

## Development

```sh
npm install
npm run dev        # localhost:5173
npm run build      # client build, SSR build, then prerender
npm run preview    # serve dist/
npm test           # design tokens, link health, drawings, asset budget
npm run lint
```

`npm run build` does three things in order: builds the client bundle, builds an
SSR bundle from `src/entry-server.js`, then runs `scripts/prerender.mjs` to
write one real HTML file per route with its own `<title>`, description,
canonical and OG tags — plus `sitemap.xml`, `robots.txt`, and a `404.html`
rendered from an unknown route.

**Prerendering is not an optimisation here, it is a correctness fix.** GitHub
Pages has no rewrites, so a single-page app has to serve deep links through
`404.html`. That returns the right body with the wrong *status*, and link
unfurlers and crawlers check status before they parse — so a case-study link
pasted into LinkedIn previewed as the home page. Real files fix it, and make
the pages readable without JavaScript as a side effect.

## Design

`DESIGN.md` keeps apart what the site says and how it looks. It records the visual system: the palette and its measured contrast ratios,
what each of the three typefaces is for, where the single accent is allowed to
appear, and how the light and dark stocks differ. Read it before changing `index.css` —
the tests assert several of those decisions, and they will tell you which ones.
