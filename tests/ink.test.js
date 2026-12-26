import { describe, expect, it } from 'vitest';
import { PRINTS } from '../src/data/prints.js';
import { crop, cropShare } from '../src/lib/ink.js';

/** Where object-fit: cover and object-position put the picture, per CSS. */
function cover({ w, h, focus }, width, height) {
  const scale = Math.max(width / w, height / h);
  const top = (height - h * scale) * cropShare(focus);
  const left = (width - w * scale) / 2;
  return [width / (w * scale), height / (h * scale), -left / (w * scale), -top / (h * scale)];
}

describe('print crops', () => {
  it('draws the canvas exactly over the still, at any shape of frame', () => {
    for (const [id, print] of Object.entries(PRINTS)) {
      for (const [width, height] of [[677, 800], [1440, 547], [390, 200], [320, 296]]) {
        crop(print, width, height).forEach((value, i) => {
          expect(value, `${id} at ${width}x${height}`).toBeCloseTo(cover(print, width, height)[i], 9);
        });
      }
    }
  });

  it('never leaves the picture', () => {
    for (const print of Object.values(PRINTS)) {
      const [sx, sy, x, y] = crop(print, 1440, 547);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + sx).toBeLessThanOrEqual(1 + 1e-9);
      expect(y + sy).toBeLessThanOrEqual(1 + 1e-9);
    }
  });
});
