/**
 * Plays a piece for as long as the reader wants it. The piece goes its own way, like any
 * track, and the scroll only moves one thing in it: how much energy it has.
 *
 * A piece is { bpm, swing?, make(ctx, out, random) }, and make() returns
 * { step(step, time, energy), turn(step, time, { dir, count, energy }) }. step() is a
 * sixteenth, laid down about a third of a second ahead. `energy` goes from 0, somebody has
 * been reading for a while, to 1, somebody is flicking through. It rises and falls over
 * seconds, so a piece may steer its knobs by it directly. turn() answers a card that has
 * been turned, on the very next sixteenth, which step() has been through already.
 */
import { gain, seeded } from './kit.js';

/** What is left to go to full energy shrinks by this much with each card. */
const PUSH = 0.3;
/** It starts here, and sinks back to a third in this many seconds. */
const START = 0.3;
const COOLS = 32;
/** What is heard follows within about this many seconds. */
const FOLLOWS = 2.5;
/** How far ahead notes are laid down, in seconds, and how often, in milliseconds. */
const AHEAD = 0.35;
const OFTEN = 60;

export function conductor(ctx, piece, out, seed) {
  const band = piece.make(ctx, out, seeded(seed));
  const length = 60 / piece.bpm / 4;
  const late = (step) => (step % 2 ? (piece.swing ?? 0) * length : 0);
  let [step, time, start, heat, energy, count] = [0, 0, 0, START, START, 0];
  return {
    get energy() {
      return energy;
    },
    begin(at) {
      time = start = at;
    },
    /** Lays down everything that is due before `until`. */
    upTo(until) {
      for (; time < until; time += length, step++) {
        heat *= Math.exp(-length / COOLS);
        energy += (heat - energy) * (1 - Math.exp(-length / FOLLOWS));
        band.step(step, time + late(step), energy);
      }
    },
    /** A card has been turned, down (1) or up (-1). */
    turn(dir, now) {
      heat += (1 - heat) * PUSH;
      const next = Math.max(0, Math.ceil((now - start) / length));
      band.turn(next, start + next * length + late(next), { dir, count: count++, energy });
    },
  };
}

export function play(ctx, piece, { seed, tell, volume = 0.8 }) {
  const loud = gain(ctx, 0, ctx.destination);
  const all = conductor(ctx, piece, loud, seed);
  let [away, clock] = [false, 0];
  const ahead = () => {
    if (ctx.state !== 'running') return;
    all.upTo(ctx.currentTime + AHEAD);
    tell?.(all.energy);
  };
  const fade = (to) => loud.gain.setTargetAtTime(to, ctx.currentTime, 0.12);
  const hush = (down) => {
    if (down === away) return;
    away = down;
    clearTimeout(clock);
    fade(down ? 0 : volume);
    // Its clock stands still as well, so that it goes on where it was.
    if (down) clock = setTimeout(() => ctx.suspend(), 500);
    else ctx.resume();
  };
  all.begin(ctx.currentTime + 0.12);
  ahead();
  fade(volume);
  const often = setInterval(ahead, OFTEN);
  return {
    /** All of it, for an ear. */
    loud,
    hush,
    turn: (dir) => away || all.turn(dir, ctx.currentTime + 0.015),
    stop() {
      clearInterval(often);
      clearTimeout(clock);
      fade(0);
      setTimeout(() => ctx.close(), 700);
    },
  };
}
