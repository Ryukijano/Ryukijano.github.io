// @vitest-environment node
/** The optics: that they have their stills, and that what their captions claim is so. */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { OPTICS, OPTIC_FOR, opticSrc } from '../src/data/optics.js';
import { advance, apart, err } from '../src/optics/cloth.js';

const DIST = resolve(import.meta.dirname, '..', 'dist');

describe('the optics', () => {
  it.each(Object.entries(OPTICS))('%s has a still, and words that say what it may claim', async (id, optic) => {
    const { width, height, format } = await sharp(join(DIST, opticSrc(id))).metadata();
    expect([width, height, format]).toEqual([1600, 900, 'webp']);
    for (const key of ['alt', 'caption', 'scope', 'reads']) expect(optic[key], key).toMatch(/\S{3}/);
    expect(optic.rule.start).toBeGreaterThanOrEqual(optic.rule.min);
    expect(optic.rule.start).toBeLessThanOrEqual(optic.rule.max);
  });

  it.each(Object.entries(OPTIC_FOR))('%s shows its optic, with the caption, before any script', (slug, id) => {
    const html = readFileSync(join(DIST, 'work', `${slug}.html`), 'utf8');
    expect(html).toContain(`src="${opticSrc(id)}"`);
    expect(html).toContain(OPTICS[id].scope);
  });
});

describe('the cloth', () => {
  const sheet = () => {
    const at = new Float64Array(3 * 48 * 30);
    for (let i = 0; i < at.length / 3; i += 1) at.set([((i % 48) / 47 - 0.5) * 1.42, 0.47 - Math.floor(i / 48) / 30, 0], 3 * i);
    return [at, at.slice()];
  };
  /** How far a spoilt copy is from one left alone, in metres, after so many steps. */
  const drift = (size, steps) => {
    const [alone, spoilt] = [sheet(), sheet()];
    for (let k = 0; k < steps; k += 1) {
      advance(alone, k / 60);
      advance(spoilt, k / 60);
      err(spoilt, size, k, 1);
    }
    return apart(alone[0], spoilt[0]);
  };

  it('stays white for as long as no step is spoilt', () => {
    expect(drift(0, 24)).toBe(0);
  });

  it('spoils a step by about what the rule says, and lets it grow', () => {
    const first = drift(0.001, 1);
    expect(first).toBeGreaterThan(0.0008);
    expect(first).toBeLessThan(0.0012);
    expect(drift(0.001, 32)).toBeGreaterThan(8 * first);
  });
});
