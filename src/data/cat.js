/** What is said beside the cat: of the jump it just made, or of any, and what can be done with it. */
export const SLIP = {
  did: 'It tried {count} jumps in its head and made the red one.',
  does: 'Before it jumps, it tries a few hundred jumps in its head and makes the best one.',
  can: 'You can pick it up and throw it',
  keys: ', or steer it with the arrow keys',
};

/** The shelves it is misled on, in shares of the box they hang in: from the left, from the top, and how wide. */
export const SHELVES = [
  [0.04, 0.62, 0.17],
  [0.27, 0.36, 0.13],
  [0.46, 0.7, 0.14],
  [0.62, 0.3, 0.16],
  [0.84, 0.56, 0.13],
];

/** How many jumps it can be given to try from where it is. It tries more from wherever the best of those land. */
export const FUTURES = [2, 5, 15, 50, 150, 400];
