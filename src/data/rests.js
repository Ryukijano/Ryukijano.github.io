/** The feed’s pictures without words, for a reader who can’t see them. */
export const RESTS = {
  blossom: 'A print of a hillside covered in pink blossom, with a white wave breaking over it like cloud.',
  cove: 'A woodblock print of a rocky cove: low cloud over a blue headland, surf running up to two beached boats.',
  pine: 'A print of an armoured figure resting under a pine by the sea at night, below a red moon.',
  shore: 'A beach from above, where the surf breaks into lines of code and the sea goes dark indigo.',
  moon: 'A stitched picture of a full yellow moon behind blossom, above a dark tiled roof.',
  board: 'A silver figure of Christ from a crucifix, lying upside down on a crowded green circuit board.',
  rail: 'A railway yard from above, its lines of rolling stock breaking up into bars of colour.',
  dusk: 'The end of a sunset over a calm sea, the sky pink above and orange along the water.',
  ridges: 'White lines on indigo, folded into ridges like the contours of a mountain range.',
  shrine: 'A tall red festival float with a small tree on its mast, above a crowd in a city street, all built out of coloured rectangles.',
  paint: 'Thick strokes of blue, green and pink paint over a circuit board, with small figures in bright coats walking across it.',
};

/** What stands on the last card, the first time round, the second, and every time after that. `mixed` is for when other people’s work is in between. */
export const ENDS = [
  {
    title: 'You’ve reached the bottom',
    line: 'Go outside for a bit, or keep going and it all comes round again in a different order.',
    mixed: 'Go outside for a bit, or keep going. Mine all come round again in a different order, with more of other people’s in between.',
  },
  { title: 'Twice round', line: 'If you’re this interested, you could', reach: true },
  {
    title: 'Still here?',
    line: 'There’s nothing new further down, but I won’t stop you. You could also',
    mixed: 'There’s nothing new of mine further down, but I won’t stop you. You could also',
    reach: true,
  },
];
