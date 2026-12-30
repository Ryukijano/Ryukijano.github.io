# Gyanateet Dutta · portfolio redesign

Start here for the Astra handoff. This is a design kit for the existing homepage and portfolio. Keep the live site unchanged until the redesign has been reviewed. The old profile names and gallery concepts in [Gemini’s prototype](gemini.html) are superseded.

> The words, the order of the pages and the catalogue follow [the editorial revision](editorial-revision.md), which came later. This file is the brief for how the site looks.

## Direction

Use one name, **Gyanateet Dutta**. Introduce the research technician at the University of Leeds through the work. A possible opening is “I work on surgical video and robot learning at Leeds. Games and graphics got me into computing.” Link to a real project immediately.

1. Keep the paper grain, Japanese print margins, vermilion seal, Source Serif 4 and IBM Plex. Keep Indigo and Washi. Use the moonlit pine and the coastal cove as starting points for the two themes. Keep text off busy imagery.
2. Bring Gemini’s motion into the site itself. Try a large moving image beside the introduction, a quiet transition in the project list and the sleeping cat at the footer. Draw from all twenty assets across the site. Avoid a separate art gallery, captions tying illustrations to research, glass panels, chips and competing animations.
3. Replace the three alias labels everywhere with subject filters. Keep account URLs, historical links and useful project pages working. Check headings, metadata, menus, mobile navigation, the personal note and screen-reader labels. Preserve the childhood photograph and Kanagawa print in the story.
4. Use genuine project screenshots and measured results in case studies. Keep research diagrams, captions, provenance and evaluation limits together. Decorative artwork never serves as evidence.
5. Keep pause and reduced-motion support, keyboard access, still fallbacks and lazy loading. Check 320, 390, 760 and 1440 px, both themes, link previews, deep links and the CV. Run the repository build before tests, then lint and browser checks.

## Proposed navigation

```mermaid
flowchart TD
  H["Home · Gyanateet Dutta"] --> W["Work"]
  H --> R["Research"]
  H --> P["Playground"]
  H --> N["Writing"]
  H --> A["About"]
  A --> C["CV"]
  W --> G["Graphics & Systems"]
  W --> V["AI & Robotics"]
  W --> Q["Quantum Computing"]
  R --> E["Papers and case studies"]
  P --> D["Interactive experiments"]
```

Work filters can overlap. Link CV directly from the header as well. Inspect the existing source in [portfolio.js](../src/data/portfolio.js) and [publications.js](../src/data/publications.js).

## Artwork and handoff

[Asset index](assets.md) · [GIF exports](gifs/) · [Animated WebPs](loops/) · [Still WebPs](thumbs/) · [Original JPGs](source-images/) · [Existing figure definitions](../src/data/drawings.js) · [Existing diagrams](../media/)

The first eight WebP pairs are from the supplied ZIP. Twelve more have procedural motion. GIFs use a smaller palette and resolution for compatibility. Prefer the WebPs on the existing site. Confirm credits and reuse permissions before featuring collected artwork publicly.

Keep this folder outside public/. For a React implementation, move only used assets into the deployed paths and reference them in prerendered HTML. For a WordPress prototype, import the GIFs at full size with their matching stills and preserve the original URLs or add redirects. This kit contains no WordPress installation or theme. The reference HTML uses local paths for the original eight pairs and keeps its original interactions.

## Motion behaviour

```mermaid
flowchart TD
  A["Load still"] --> B{"Reduced motion or paused?"}
  B -->|Yes| C["Keep still and offer Play"]
  B -->|No| D{"Visible on screen?"}
  D -->|Yes| E["Load one loop"]
  D -->|No| F["Defer loading"]
  E -->|Pause| C
  E -->|Off screen| F
  F -->|Visible| B
  C -->|Play| D
```
