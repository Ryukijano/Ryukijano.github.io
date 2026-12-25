# Films of the drawings

A [Remotion](https://www.remotion.dev) project that films the programs in
`../src/kinetic`. Nothing is drawn here: the scenes, their inks, their pace and
the plate printed round them are the site's own, so a film and the page can
never show two versions of one figure.

| composition | what it is |
|---|---|
| `Reel-wide` | the 52-second film, 1920 by 1080, for YouTube and X |
| `Reel-tall` | the same film, 1080 by 1920, for a phone |
| `Plate` | any one drawing as a finished plate, with its caption and scope |

All of them run at 60 frames a second and are silent.

```sh
npm install --prefix video     # once
npm run video                  # Remotion Studio, to look and scrub

cd video
npx remotion render Reel-wide out/reel-wide.mp4
npx remotion render Plate out/walk.mp4 \
  --props='{"scene":"quantum-walk","stock":"dark","format":"1:1"}'
npm run lint                   # eslint and the type checker
```

`scene` is a file name from `src/kinetic/scenes`, `stock` is `light` or `dark`,
and `format` is one of the shapes in `src/kinetic/plate.js`.

## Changing the reel

`src/Reel.tsx` lists the excerpts: which drawing, from which moment to which, the
sentence under it and its scope. Keep the scope. A film travels without the page
that explains it. Look at a few frames with `npx remotion still` before
rendering the whole of it.

## Licence

Remotion is free for individuals and small companies. Larger ones need a
[licence](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md).
