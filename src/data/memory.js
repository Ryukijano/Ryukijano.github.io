/**
 * What the memory on /playground holds, and what to call each of them. The credited
 * print is not among them, since nothing is ever painted over it.
 */
export const HELD = {
  agate: 'the agate that turns into a circuit',
  blossom: 'the pink hillside',
  board: 'the figure on the circuit board',
  canal: 'the canal',
  canopy: 'the tree in blossom',
  cloud: 'the broken cloud',
  contact: 'the reaching hand',
  cove: 'the cove',
  crossing: 'the crossing',
  dusk: 'the sunset',
  frames: 'the wall of frames',
  garden: 'the garden',
  glitch: 'the glitch',
  hall: 'the endless hall',
  harbour: 'the zebra water',
  isoline: 'the skater on the lines',
  meadow: 'the computer in the field',
  moon: 'the moon behind blossom',
  offline: 'the man with a screen for a head',
  orbit: 'the rings of light',
  paint: 'the painted board',
  palms: 'the palms',
  pine: 'the pine at night',
  rail: 'the rail yard',
  reeds: 'the gold reflection',
  ridges: 'the blue ridges',
  river: 'the river',
  savanna: 'the sky over the savanna',
  shore: 'the shore',
  shrine: 'the street festival',
  signal: 'the pile of old machines',
  street: 'the green wave',
  tiles: 'the tiles',
  torii: 'the red gates',
  tower: 'the tower',
  wires: 'the coloured wires',
};

/** They lie on one sheet, this many to a row, each this many pixels large. */
export const SHEET = '/assets/images/memory.webp';
export const ACROSS = 6;
export const PIECE = { w: 216, h: 288 };

/** Wipes to begin with: an ink, how far down, and from where to where across. */
export const WIPES = [
  [['Blue', 0.22], ['Green', 0.82]],
  [['Orange', 0.14], ['Night', 0.88, 0.6, 0.9]],
  [['Pink', 0.3], ['Gold', 0.52]],
  [['Night', 0.5], ['Pink', 0.7]],
  [['Blue', 0.14], ['White', 0.5, 0.1, 0.4]],
  [['Night', 0.3], ['Gold', 0.86]],
];
