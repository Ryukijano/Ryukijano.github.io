// @vitest-environment node
/**
 * The design tokens, asserted.
 *
 * These test decisions rather than appearance, which is the point: the site is
 * under active redesign, so a suite that goes red when a layout changes would
 * be abandoned within a fortnight. A contrast floor and a scale ratio survive
 * any amount of re-layout, and they catch the failures nothing on screen
 * would — palette changes still have to clear the contrast floors on both
 * stocks. DESIGN.md records why each number is what it is.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');

function customProperty(name) {
  const m = css.match(new RegExp(`--${name}:\\s*([^;]+);`));
  if (!m) throw new Error(`--${name} is not defined in src/index.css`);
  return m[1].trim();
}

const srgb = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const linear = (c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
const luminance = (rgb) => 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]);

export function contrast(a, b) {
  const [x, y] = [luminance(srgb(a)), luminance(srgb(b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const PALETTE = [
  'washi', 'washi-deep', 'washi-lift',
  'ink', 'ink-muted', 'seal', 'seal-bright',
];

describe('palette', () => {
  it.each(PALETTE)('--color-%s is a six-digit hex', (name) => {
    expect(customProperty(`color-${name}`)).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('--color-rule is the ink at low alpha, not a separate grey', () => {
    const ink = srgb(customProperty('color-ink'));
    const rule = customProperty('color-rule');
    expect(rule).toMatch(/^rgba\(/);
    const [r, g, b] = rule.match(/[\d.]+/g).map(Number);
    expect([r, g, b]).toEqual(ink);
  });

  // Floors, not exact values, so the palette can be tuned but not broken.
  // Light stock: 11.84 / 13.02 / 5.86 / 6.44 / 6.05 / 6.65.
  it.each([
    ['ink', 'washi', 7],
    ['ink', 'washi-lift', 7],
    ['ink-muted', 'washi', 4.5],
    ['ink-muted', 'washi-lift', 4.5],
    ['seal', 'washi', 4.5],
    ['seal', 'washi-lift', 4.5],
  ])('%s on %s clears %s:1', (fg, bg, floor) => {
    const ratio = contrast(customProperty(`color-${fg}`), customProperty(`color-${bg}`));
    expect(ratio).toBeGreaterThanOrEqual(floor);
  });

  it('warns nobody: seal-bright is decorative only', () => {
    // 4.32 against near-white washi, below AA. Fine on .seal, which is aria-hidden.
    // Asserted so that using it for real text is a deliberate act.
    const uses = [...css.matchAll(/([.#][\w-]+)\s*\{[^}]*--color-seal-bright[^}]*\}/g)];
    expect(uses.map((m) => m[1])).toEqual(['.seal']);
  });
});

describe('type scale', () => {
  // --step--1 is the floor. A step below it once carried tracked capitals;
  // labels are sentences now, and nothing on a page is smaller than 13px.
  const scaled = ['--step--1', '--step-0', '--step-1', '--step-2',
                  '--step-3', '--step-4', '--step-5', '--step-6',
                  '--step-7', '--step-8'];

  it('is a clean 1.25 from --step--1 upward', () => {
    // +/- 0.02, because the tokens are rounded to sensible rem values rather
    // than carrying the exact powers of 1.25.
    const rem = scaled.map((s) => parseFloat(customProperty(s.replace('--', ''))));
    for (let i = 1; i < rem.length; i += 1) {
      const ratio = rem[i] / rem[i - 1];
      expect(ratio, `${scaled[i - 1]} -> ${scaled[i]}`).toBeGreaterThan(1.23);
      expect(ratio, `${scaled[i - 1]} -> ${scaled[i]}`).toBeLessThan(1.27);
    }
  });

  it('has nothing under 13px, and sets no label in capitals', () => {
    expect(parseFloat(customProperty('step--1')) * 16).toBeGreaterThanOrEqual(13);
    expect(css).not.toContain('--step--2');
    expect(css).not.toMatch(/text-transform:\s*uppercase/);
    const sizes = [...css.matchAll(/font-size:\s*([\d.]+)rem/g)].map((m) => Number(m[1]) * 16);
    for (const size of sizes) expect(size).toBeGreaterThanOrEqual(13);
  });

  it('keeps the body of a page to a heading, a title, a text and a small size', () => {
    // Display sizes are for the opening of a page: its name, or the owner's.
    const display = [...css.matchAll(/([^{}]+)\{[^{}]*font-size:[^;]*--step-([5-9]|10)\)/g)].map((m) => m[1].trim().split(/\s+/).at(-1));
    expect([...new Set(display)].sort()).toEqual(['.head__title', '.hero__name']);
  });

  it('reads text at 17px, so the scale is anchored where the body is', () => {
    expect(parseFloat(customProperty('step-0'))).toBeCloseTo(1.0625, 4);
  });
});

describe('measures', () => {
  it('the reading column is narrower than the sheet', () => {
    // The lede used to be capped at 62ch inside a 40rem sheet the body copy
    // filled, so the introduction was narrower than what it introduced.
    const read = parseFloat(customProperty('measure-read'));
    const sheet = parseFloat(customProperty('measure'));
    const wide = parseFloat(customProperty('measure-wide'));
    expect(read).toBeLessThan(sheet);
    expect(sheet).toBeLessThan(wide);
  });

  it('the nav keeps one width, so its links do not jump between routes', () => {
    expect(css).toMatch(/\.site-nav__bar\s*\{[^}]*max-width:\s*var\(--nav-measure\)/);
  });
});

describe('non-negotiables', () => {
  it('sets native controls for both stocks', () => {
    expect(css).toMatch(/color-scheme:\s*light/);
    expect(css).toMatch(/html\[data-theme='dark'\]\s*\{\s*color-scheme:\s*dark/);
  });

  it('keeps dark ink, secondary text and accent readable on both grounds', () => {
    const dark = css.match(/html\[data-theme='dark'\]\s*\{([^}]+)\}/)?.[1];
    expect(dark).toBeTruthy();
    const token = (name) => dark.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6});`, 'i'))?.[1];
    for (const ground of ['washi', 'washi-lift']) {
      expect(contrast(token('ink'), token(ground))).toBeGreaterThanOrEqual(7);
      expect(contrast(token('ink-muted'), token(ground))).toBeGreaterThanOrEqual(4.5);
      expect(contrast(token('seal'), token(ground))).toBeGreaterThanOrEqual(4.5);
    }
    const [r, g, b, alpha] = dark.match(/--color-rule:\s*rgba\(([^)]+)\)/)[1].match(/[\d.]+/g).map(Number);
    expect([r, g, b]).toEqual(srgb(token('ink')));
    expect(alpha).toBe(0.18);
  });

  it('keeps the light under the text', () => {
    const z = (name) => Number(css.match(new RegExp(`\\.${name}\\s*\\{([^}]*)\\}`))[1].match(/z-index:\s*(-?\d+)/)?.[1] ?? 0);
    expect(z('lamp')).toBeLessThan(0);
    expect(z('print__body')).toBeGreaterThan(z('lamp'));
  });

  it('spends the accent only on the scope convention and on interaction', () => {
    const blocks = [...css.matchAll(/([^{}]+)\{[^}]*var\(--color-seal\)[^}]*\}/g)];
    const selectors = new Set(
      blocks.flatMap((m) =>
        m[1]
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    );

    const CONVENTION = /^\.scope__label$/;
    const INTERACTION = /(:focus-visible|:hover|\.is-active|\.is-on|::selection)/;

    const stray = [...selectors].filter(
      (s) => !CONVENTION.test(s) && !INTERACTION.test(s),
    );
    expect(stray).toEqual([]);
  });
});

describe('the paper', () => {
  it('is plain: no fibre, grain or engraving is drawn on it', () => {
    expect(css).not.toMatch(/fibre|feTurbulence|engraving\.svg|__grain/);
    expect(css).not.toMatch(/\.atmo/);
  });
});
