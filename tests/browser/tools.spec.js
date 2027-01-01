/** The Tools page, from the home page and back. */
import { expect, test } from '@playwright/test';
import { settle } from './live.js';

test('the page is reached from the home page, and Back goes all the way to the same place', async ({ page }) => {
  const title = page.getByRole('heading', { level: 1 });
  const y = () => page.evaluate(() => window.scrollY);
  await page.goto('/home');
  await page.evaluate(() => (window.stayed = true));
  const from = [];
  // The playground is where the home page sends a reader who wants more.
  for (const [link, next] of [[page.getByRole('link', { name: 'More experiments' }), 'Playground'], [page.locator('main').getByRole('link', { name: 'Tools', exact: true }), 'Tools']]) {
    await link.hover();
    from.push([await title.textContent(), await y()]);
    await link.click();
    await expect(title).toHaveText(next);
    await expect.poll(y).toBe(0);
  }
  await settle(page);
  await expect(page.getByRole('heading', { name: 'Software I’ve written' })).toBeVisible();
  for (const [name, place] of from.reverse()) {
    await page.goBack();
    await expect(title).toHaveText(name);
    await expect.poll(y).toBe(place);
  }
  expect(await page.evaluate(() => window.stayed), 'a page was loaded afresh').toBe(true);
});
