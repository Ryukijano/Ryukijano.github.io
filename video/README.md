# Films of the drawings

A [Remotion](https://www.remotion.dev) project that films the programs in
`../src/kinetic`. Nothing is drawn here: the scenes, their inks, their pace and
the plate printed round them are the site's own, so a film and the page can
never show two versions of one figure.

| composition | what it is |
|---|---|
| `Plate` | any one drawing as a finished plate, with its caption and scope |

It runs at 60 frames a second and is silent.

```sh
npm install --prefix video     # once
npm run video                  # Remotion Studio, to look and scrub

cd video
npx remotion render Plate out/walk.mp4 \
  --props='{"scene":"quantum-walk","stock":"dark","format":"1:1"}'
npm run lint                   # eslint and the type checker
```

`scene` is a file name from `src/kinetic/scenes`, `stock` is `light` or `dark`,
and `format` is one of the shapes in `src/kinetic/plate.js`.

## Licence

Remotion is free for individuals and small companies. Larger ones need a
[licence](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md).
