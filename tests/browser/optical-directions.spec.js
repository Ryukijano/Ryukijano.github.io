import { expect, test } from '@playwright/test';

for (const path of ['/', '/research']) {
  test(`optical plates stay decorative and inside the existing research layout on ${path}`, async ({ page }) => {
    await page.goto(path);
    const plates = page.locator('main .direction-plate');
    await expect(plates).toHaveCount(3);
    for (const plate of await plates.all()) {
      await expect(plate).toHaveAttribute('alt', '');
      await plate.scrollIntoViewIfNeeded();
      await expect.poll(() => plate.evaluate(img => img.complete && img.naturalWidth)).toBe(1120);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      await page.evaluate(() => innerWidth),
    );
  });
}
