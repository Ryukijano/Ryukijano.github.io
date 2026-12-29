/**
 * axe-core on each distinct page type.
 *
 * Types, not every route: the case studies are one component rendering one data
 * shape, and so are the studio's thirty benches, so auditing them all costs five
 * times the runtime for no extra signal. Both viewport projects run, because the
 * layout changes at 899px.
 *
 * WCAG 2.1 A + AA only. Not `best-practice`, whose `region` and
 * `landmark-one-main` opinions argue with a hand-built print layout and
 * generate exactly the noise that gets an a11y suite switched off.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { settle } from './live.js';

const PAGES = [
  ['home', '/'],
  ['work catalogue', '/work'],
  ['case study', '/work/aims-surgical-phase-detection'],
  ['case study with a live figure', '/work/city-of-london-quantum-hackathon'],
  ['gallery', '/figures'],
  ['studio', '/studio'],
  ['studio with one drawing asked for', '/studio/quantum-walk'],
  ['tools', '/tools'],
  ['note', '/notes/beige-pc'],
  ['research', '/research'],
  ['playground', '/playground'],
  ['writing', '/writing'],
  ['about', '/about'],
  ['old profile address', '/persona/ryoushi'],
  ['not found', '/nope'],
];

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const report = (violations) =>
  violations
    .map(
      (v) =>
        `${v.id} (${v.impact}): ${v.help}\n` +
        v.nodes.map((n) => `      ${n.target.join(' ')}\n      ${n.failureSummary}`).join('\n'),
    )
    .join('\n\n');

for (const [name, path] of PAGES) {
  test(`${name} has no WCAG A/AA violations`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await settle(page);

    const { violations } = await new AxeBuilder({ page })
      .withTags(TAGS)
      // Contrast is audited separately: the light lies behind the text,
      // and axe cannot resolve a background it sees through.
      .disableRules(['color-contrast'])
      .analyze();

    expect(violations, `\n${report(violations)}`).toEqual([]);
  });

  test(`${name} passes contrast with the light off`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await settle(page);
    // Without this axe returns `incomplete` -- not a pass, not a failure --
    // for essentially all body text, because of the light. lamp.spec.js and
    // bloom.spec.js measure text on it.
    await page.addStyleTag({ content: '.lamp, .bloom { display: none !important }' });

    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2aa'])
      .withRules(['color-contrast'])
      .analyze();

    expect(violations, `\n${report(violations)}`).toEqual([]);
  });

  test(`${name} passes contrast on dark stock`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await settle(page);
    await page.addStyleTag({ content: '.lamp, .bloom { display: none !important }' });

    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2aa'])
      .withRules(['color-contrast'])
      .analyze();

    expect(violations, `\n${report(violations)}`).toEqual([]);
  });
}

test('every page has exactly one h1 and a reachable #main', async ({ page }) => {
  for (const [name, path] of PAGES) {
    await page.goto(path);
    expect(await page.getByRole('heading', { level: 1 }).count(), name).toBe(1);
    expect(await page.locator('#main').count(), name).toBe(1);
    // The skip link's target must be focusable or the skip link is a no-op.
    expect(await page.locator('#main[tabindex="-1"]').count(), name).toBe(1);
  }
});

test('lists keep their list semantics', async ({ page }) => {
  // Tailwind's preflight sets `list-style: none` on every ul, which drops the
  // `list` role in Safari/VoiceOver -- so a reader cannot tell where the
  // publication list starts or how long it is. role="list" restores it.
  for (const path of ['/', '/work', '/research', '/writing', '/playground', '/studio', '/tools']) {
    await page.goto(path);
    const uls = await page.locator('ul').count();
    const roled = await page.locator('ul[role="list"]').count();
    expect(roled, `${path}: ${uls - roled} of ${uls} <ul> missing role="list"`).toBe(uls);
  }
});
