// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CHECKS, D, decode, isLogicalError, syndrome } from '../src/lib/surface.js';

const pairs = [...Array(D * D).keys()].flatMap((a) => [...Array(a).keys()].map((b) => new Set([a, b])));

describe('the surface code in the playground', () => {
  it('has the twelve Z checks of a distance-five rotated code', () => {
    expect(CHECKS).toHaveLength(12);
    expect(CHECKS.filter((c) => c.qubits.length === 4)).toHaveLength(8);
    expect(CHECKS.filter((c) => c.qubits.length === 2)).toHaveLength(4);
  });

  it('always returns a correction that quiets every check', () => {
    for (let seed = 0; seed < 4000; seed += 1) {
      const errors = new Set([...Array(D * D).keys()].filter((q) => Math.sin(seed * 99.7 + q * 12.3) > 0.4));
      const fix = decode(syndrome(errors));
      const residual = new Set([...errors, ...fix].filter((q) => errors.has(q) !== fix.has(q)));
      expect(syndrome(residual)).toEqual([]);
    }
  });

  it('corrects every one- and two-qubit error, which is what distance five promises', () => {
    for (const errors of [...[...Array(D * D).keys()].map((q) => new Set([q])), ...pairs]) {
      expect(isLogicalError(errors, decode(syndrome(errors))), [...errors].join()).toBe(false);
    }
  });

  it('is fooled by a chain of three along a row, and silent about a whole one', () => {
    const three = new Set([10, 11, 12]);
    expect(isLogicalError(three, decode(syndrome(three)))).toBe(true);
    const row = new Set([10, 11, 12, 13, 14]);
    expect(syndrome(row)).toEqual([]);
    expect(isLogicalError(row, new Set())).toBe(true);
  });
});
