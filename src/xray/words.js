const SIDE = ['left', 'right'];
/** The lines of the strip that are thicker while the lens is on a joint (src/xray/strip.js). */
const LINES = { shoulder: '; the three thick lines are the shoulder', elbow: '; the thick line is the elbow', wrist: '; the two thick lines are the wrist', hand: '; the thick line turns the hand' };
const whole = (v) => String(Math.abs(Math.round(v)));
/**
 * The robot on the Xraybot page (src/xray). Its words are made from what it measures: `says` for what is in the
 * lens, and for each arm what the number of its network's three inputs mean. `start` is measured at its still
 * (scripts/make-xray.mjs).
 */
export const XRAY = {
  alt: 'A line drawing of a robot from the waist up. One of its hands holds a round lens to its own head, and through the lens the casing is a dark ghost with a small network of dots and lines in it.',
  act: 'Move the lens, or send it to',
  caption: 'The network in the robot’s head is told where the lens is and answers with seven joint angles, and the arm goes to hold it.',
  kinds: 'The three readings are of the kinds Xraybot keeps for every step of a real policy: what goes in, how strongly the layers respond, and what comes out.',
  scope: 'A toy with 295 parameters that can only reach. The policies in Xraybot are other people’s, and far larger.',
  asks: { cameras: 'Cameras', network: 'Network', computer: 'Computer', elbow: 'Elbow', hand: 'Hand' },
  says: {
    cameras: (v) => `Cameras, turned ${whole(v)}° to ${v < 0 ? 'its right' : 'its left'}`,
    network: (v) => `The network, ${v} numbers`,
    computer: (v) => `Computer, ${Math.round(v).toLocaleString('en-GB')} runs of the network`,
    battery: () => 'Battery, 12 cells in one string',
    shoulder: (v) => `Shoulder, raised ${whole(v)}°`,
    elbow: (v) => `Elbow, bent ${whole(v)}°`,
    wrist: (v) => `Wrist, bent ${whole(v)}°`,
    hand: (v) => `Gripper, ${v.toFixed(1)} cm open`,
  },
  nothing: 'Nothing to read here',
  heads: ['It is told where to reach', 'Its three layers respond', 'It answers with seven joint angles'],
  told: ([x, y, z]) => [[whole(x), x < 0 ? 'cm inwards' : 'cm outwards'], [whole(y), y < 0 ? 'cm down' : 'cm up'], [whole(z), 'cm forward']],
  whence: (arm, mode) => `from its ${SIDE[arm]} shoulder to ${mode === 'hold' ? 'the rim of the lens' : mode === 'reach' ? 'as near the lens as it reaches' : mode === 'rest' ? 'where the hand hangs' : 'where the hand is held'}`,
  lines: (part, leapt) => `${leapt ? 'its last few answers, one after another' : 'over the last four seconds it moved'}${LINES[part] ?? ''}`,
  start: {
    part: 'network', value: 295, arm: 1, mode: 'hold', told: [-27, 15, 22], heard: [0.71, 0.59, 0.4], angles: [52, 15, -50, 132, -10, -16, -14],
    strip: [[-1.33, -4, 44, -51, 126, 25, 30, -87], [-1.27, 2, 38, -48, 130, 15, 22, -63], [-1.2, 18, 29, -47, 134, 2, 8, -37], [-1.13, 35, 22, -49, 135, -6, -5, -24], [-1.07, 45, 18, -50, 134, -9, -12, -18], [-1, 49, 16, -50, 133, -10, -15, -15], [-0.93, 51, 16, -50, 132, -10, -16, -14], [-0.87, 52, 15, -50, 132, -10, -16, -14], [0, 52, 15, -50, 132, -10, -16, -14]],
  },
};
export const xraySrc = (stock, shape) => `/assets/optics/xray-${stock}${shape}.webp`;
