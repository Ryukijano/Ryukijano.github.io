/** The light behind the pages: that it is quiet enough to read on, moves, and stops when asked. */
import { expect, test } from '@playwright/test';
import sharp from 'sharp';

const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = ([r, g, b]) => 0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255);
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const place = (page) => page.locator('.bloom i').first().evaluate((el) => getComputedStyle(el).transform);

for (const colorScheme of ['light', 'dark']) {
  test(`every text colour can be read on the deepest of it, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/research');
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    await page.addStyleTag({ content: '#root > :not(.bloom) { display: none !important }' });
    const inks = await page.evaluate(() =>
      ['ink', 'ink-muted', 'seal'].map((name) => {
        const [, hex] = getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).match(/#(\w{6})/);
        return [name, [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))];
      }),
    );
    // Each glow at the start, the middle and the end of its way, with the others at theirs.
    for (let k = 0; k < 27; k += 1) {
      await page.locator('.bloom i').evaluateAll((glows, turn) => {
        glows.forEach((glow, i) => {
          const [move] = glow.getAnimations();
          move.pause();
          move.currentTime = (move.effect.getTiming().duration * (Math.floor(turn / 3 ** i) % 3)) / 2;
        });
      }, k);
      const { data, info } = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      let [least, most] = [1, 0];
      for (let i = 0; i < data.length; i += info.channels * 7) {
        const light = luminance([data[i], data[i + 1], data[i + 2]]);
        least = Math.min(least, light);
        most = Math.max(most, light);
      }
      expect(most, 'there is nothing there').toBeGreaterThan(least * 1.03);
      for (const [name, ink] of inks) {
        const worst = Math.min(contrast(luminance(ink), least), contrast(luminance(ink), most));
        expect(worst, `${name}, place ${k}`).toBeGreaterThanOrEqual(name === 'ink' ? 7 : 4.5);
      }
    }
  });
}

test('it goes on from page to page, and Pause holds it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const from = await place(page);
  await expect.poll(() => place(page)).not.toBe(from);
  await page.evaluate(() => (document.querySelector('.bloom').kept = true));
  await page.getByRole('link', { name: 'All projects' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Work');
  expect(await page.evaluate(() => document.querySelector('.bloom').kept), 'it started again').toBe(true);
  await page.getByRole('button', { name: 'Pause the pictures' }).click();
  await expect(page.locator('.bloom')).toHaveAttribute('data-still', 'true');
  const held = await place(page);
  await page.waitForTimeout(300);
  expect(await place(page)).toBe(held);
});

test('it stands still for a reader who has asked for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.bloom')).toHaveAttribute('data-still', 'true');
  const held = await place(page);
  await page.waitForTimeout(300);
  expect(await place(page)).toBe(held);
});
