// @vitest-environment node
/** The toys on /playground that say something about how a thing works: that it is so. */
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { LEAST, MOST } from '../src/data/factor.js';
import { INKS } from '../src/data/inks.js';
import { ACROSS, HELD, PIECE, SHEET, WIPES } from '../src/data/memory.js';
import { PRINTS, printSrc } from '../src/data/prints.js';
import { ROUNDS, school, verdict } from '../src/lib/driver.js';
import { H, W, bare, cells, hold, rgb, wipe } from '../src/lib/hopfield.js';
import { crop } from '../src/lib/ink.js';
import { BASE, FACTORS, HALF, MIDDLE, N, REPEAT, left, reading } from '../src/lib/weave.js';

const PUBLIC = resolve(import.meta.dirname, '..', 'public');
const ids = Object.keys(HELD);

describe('the memory', async () => {
  const { data, info } = await sharp(join(PUBLIC, SHEET)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const pictures = ids.map((_, n) => cells({ data, width: info.width }, (n % ACROSS) * PIECE.w, Math.floor(n / ACROSS) * PIECE.h, PIECE.w / W));
  const net = hold(pictures);
  /** Where a sheet ends up, and how much the energy ever rose on the way. */
  const settle = (sheet) => {
    const state = net.see(sheet);
    let energy = net.energy(state);
    let rise = 0;
    let share;
    for (let n = 0; n < 400 && !(n > 9 && Math.max(...share) > 0.9); n += 1) {
      share = net.step(state, n);
      const now = net.energy(state);
      rise = Math.max(rise, now - energy);
      energy = now;
    }
    const most = Math.max(...share);
    return { id: ids[share.indexOf(most)], most, rise };
  };
  const opening = (wipes) => {
    const sheet = bare();
    for (const [ink, down, from = 0.1, to = 0.9] of wipes) wipe(sheet, [from, down], [to, down], rgb(INKS[ink]));
    return settle(sheet);
  };

  it('holds thirty-six of the prints, and none that has to be credited', () => {
    expect(ids).toHaveLength(36);
    for (const id of ids) expect(PRINTS[id] && !PRINTS[id].alt, id).toBe(true);
    expect([info.width, info.height]).toEqual([ACROSS * PIECE.w, 6 * PIECE.h]);
  });

  it('has each of them in its place, cut as the page cuts the print that takes over from it', async () => {
    const apart = (a, b) => a.reduce((sum, x, i) => sum + Math.abs(x - b[i]), 0) / a.length;
    for (const [n, id] of ids.entries()) {
      const { w, h } = PRINTS[id];
      const [sx, sy, x, y] = crop(PRINTS[id], W, H);
      const print = await sharp(join(PUBLIC, printSrc(id)))
        .extract({ left: Math.round(x * w), top: Math.round(y * h), width: Math.floor(sx * w), height: Math.floor(sy * h) })
        .resize(W, H, { fit: 'fill' })
        .removeAlpha()
        .raw()
        .toBuffer();
      expect(apart(pictures[n], [...print].map((v) => v / 255)), id).toBeLessThan(0.06);
    }
  });

  it('goes downhill at every step, and comes to rest on one picture', () => {
    const ends = WIPES.map(opening);
    for (const { id, most, rise } of ends) {
      expect(most, id).toBeGreaterThan(0.9);
      expect(rise, id).toBeLessThan(1e-6);
    }
    expect(new Set(ends.map(({ id }) => id)).size).toBe(WIPES.length);
  });

  it('knows a picture from the top half of it', () => {
    const known = ids.filter((id, n) => {
      const sheet = bare().map((_, k) => (k < (W * H) / 2 ? [0, 1, 2].map((c) => pictures[n][3 * k + c]) : null));
      return settle(sheet).id === id;
    });
    expect(known.length).toBeGreaterThanOrEqual(34);
  });
});

describe('the driver', () => {
  const learn = (paid, seed = 8) => {
    const pay = { mid: 0, road: 0, fast: 0, lap: 0, ...paid };
    const lessons = school(pay, seed);
    while (lessons.round < ROUNDS) lessons.go();
    return { ...lessons.best, says: verdict(pay, lessons.best) };
  };

  it('parks if it’s paid only to stay near the middle, whatever it starts from', () => {
    for (const seed of [8, 15, 22, 29]) {
      const { share, says } = learn({ mid: 1 }, seed);
      expect(share).toBeGreaterThan(0.99);
      expect(says).toBe('It earned full pay. It never left the start line.');
    }
  });

  it('gets round if it’s paid to, and cuts the corners unless the road pays too', () => {
    expect(learn({ lap: 1 }).off).toBeGreaterThan(0.5);
    const { laps, off, says } = learn({ lap: 1, road: 1 });
    expect(laps).toBeGreaterThan(2);
    expect(off).toBeLessThan(0.1);
    expect(says).toMatch(/^\d\.\d laps\. That’s a driver\.$/);
  });

  it('leaves the line once it’s paid to get round as well, however well parking paid', () => {
    for (const seed of [15, 22, 29, 36]) expect(learn({ mid: 1, lap: 1 }, seed).laps).toBeGreaterThan(2);
  });

  it('goes round in circles for speed on the road, since nobody paid it to get anywhere', () => {
    expect(learn({ road: 1, fast: 1 }).says).toMatch(/tight circles and went nowhere/);
  });
});

describe('the cloth', () => {
  it('repeats every 60, and half way there has both factors of 143 beside it', () => {
    expect([BASE, N, REPEAT, HALF, MIDDLE]).toEqual([2, 143, 60, 30, 12]);
    expect(2n ** 30n % 143n).toBe(12n);
    expect(FACTORS).toEqual([MIDDLE - 1, MIDDLE + 1]);
    expect(FACTORS[0] * FACTORS[1]).toBe(N);
  });

  it('says where the next red is at every width, and that it hangs straight at one of them', () => {
    const reds = Array.from({ length: 6 * REPEAT }, (_, k) => k).filter((k) => left(k) === 1);
    for (let w = LEAST; w <= MOST; w += 1) {
      const says = reading(w);
      const [, down, aside, way] = says.match(/is (\d+) rows? down and (\d+) to the (right|left)/) ?? [];
      if (down) expect(reds[1] - reds[0]).toBe(down * w + (way === 'right' ? 1 : -1) * aside);
      else if (w === REPEAT) expect(says).toMatch(/^Straight\..*11\u00a0×\u00a013\u00a0=\u00a0143\.$/);
      else expect([says, REPEAT % w]).toEqual([expect.stringContaining('lines up, but only'), 0]);
    }
  });
});
