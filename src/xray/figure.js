/** The figure: the robot on a canvas, drawn only while it moves. What moves is in moves.js, and the page round it in XRay.jsx. */
import { createInk } from './ink.js';
import { createMoves } from './moves.js';
import { createPace } from './pace.js';
import { build } from './robot.js';
import net from './weights.js';

const LIGHT = { paper: '#f4f2ed', ink: '#1a237e', night: '#1a237e', bone: '#f7f5f0', warm: '#f59a82', glass: '#e6e5ea', tones: ['#ffffff', '#eceae6', '#1a237e', '#c8452b', '#dcdff0', '#f3e3c8', '#9aa3c9', '#f0a08c'], shade: 1, throws: 1 };
const DARK = { paper: '#101b2b', ink: '#efe9dc', night: '#19216a', bone: '#f4efe4', warm: '#f8a48d', glass: '#1b2738', tones: ['#1a2938', '#223446', '#0a121e', '#f28d76', '#2a3d52', '#1a2938', '#3d5068', '#f28d76'], shade: 0.8, throws: 0.9 };

/** Lens' widths a second, when it goes by itself. */
const GENTLY = 1;

/**
 * Puts the robot on a canvas, or answers null if the browser can't draw it. `onReading` is told what is measured with every
 * picture. Places are in CSS pixels from the canvas' top left corner.
 */
export function create(canvas, { onReading, dark = false } = {}) {
  const ink = createInk(canvas, { sun: [-0.62, 0.9, 0.72], line: 0.85, ...(dark ? DARK : LIGHT) });
  if (!ink) return null;
  const moves = createMoves(build(ink, net), net);
  let on = false;
  let size = [0, 0];

  function paint() {
    const { shells, insides } = moves.made;
    ink.draw({ shells, insides, view: moves.eye.view, proj: moves.eye.proj, lens: moves.lens });
    onReading?.({ ...moves.reading(), still: pace.asleep });
    // It has a good look at the computer and takes the lens back to where it was.
    if (tour === true && on && pace.asleep) tour = setTimeout(() => { tour = null; moves.send('home', 0, 0, GENTLY); go(); }, 1100);
  }
  // It has come to rest by itself, and wasn't stopped on its way by the page scrolling on.
  let rested = true;
  const pace = createPace({ ink, step(dt) { const moving = moves.step(dt); rested = !moving; return moving; }, paint });
  let tour = null; // it is showing what the lens does, or waiting to go on with that
  /** Something is wanted: move to it, or, where motion is off, be there. */
  function go() {
    if (on) { rested = false; pace.wake(); return; }
    moves.jump();
    rested = true;
    paint();
  }
  function halt() {
    clearTimeout(tour);
    tour = null;
  }
  function fit() {
    const now = [canvas.clientWidth, canvas.clientHeight];
    if (!now[0] || (now[0] === size[0] && now[1] === size[1])) return false;
    const first = !size[0];
    size = now;
    if (first) moves.begin(...now);
    else moves.camera(...now);
    // The strokes stand as far apart on every screen.
    ink.look.hatch = moves.eye.s / 3.9;
    return true;
  }
  fit();

  return {
    /** Lets it move, or stops it where it is. */
    run(yes) {
      if (yes === on) return;
      on = yes;
      if (on) pace.wake();
      else pace.stop();
    },
    /** Motion has been switched off: it is at once where it was going. */
    hold() {
      halt();
      on = false;
      if (rested) return;
      pace.stop();
      moves.jump();
      paint();
    },
    /** Nobody has touched it: the lens goes down to the chest once and comes back, which says what it is. */
    tour() {
      if (!on) return;
      tour = true;
      moves.send('computer', 0, 0, GENTLY);
      go();
    },
    /** The lens goes to the pointer, or above a finger, which would hide it. */
    point(x, y, finger = false) {
      halt();
      moves.send('follow', x, finger ? y - 0.85 * moves.eye.r : y);
      go();
    },
    leave() { halt(); moves.send('home'); go(); },
    /** The lens goes to one of: cameras, network, computer, battery, elbow, hand. */
    look(name) { halt(); moves.send(name); go(); },
    /** After a change of size, and for the first picture. */
    draw() {
      if (fit() && !on) moves.settle();
      if (!pace.asleep) return;
      paint();
      if (on) pace.wake();
    },
    dress(night) {
      Object.assign(ink.look, night ? DARK : LIGHT);
      if (pace.asleep) paint();
    },
    /** Moves on by exact steps without drawing, for the stills and the tests. Answers whether it still moves. */
    step: moves.step,
    moves,
    destroy() {
      pace.stop();
      halt();
      ink.gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
