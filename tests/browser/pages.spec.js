/**
 * Getting from page to page. Most pages have a script of their own, fetched when
 * it is wanted, so there is a moment in which it is on its way, and it may be
 * slow, or lost, or no longer wanted when it comes.
 */
import { expect, test } from '@playwright/test';
import { hold } from './live.js';

const SCRIPT = /\/assets\/PlaygroundPage-[\w-]+\.js$/;
const door = (page) => page.getByRole('link', { name: 'More experiments', exact: true });
const title = (page) => page.getByRole('heading', { level: 1 });
const HOME = /Gyanateet\s+Dutta/;

test('from the home page and back to the same place, on the same page load', async ({ page }) => {
  await page.goto('/home');
  await page.evaluate(() => (window.stayed = true));
  const link = door(page);
  await link.hover();
  const from = await page.evaluate(() => window.scrollY);
  expect(from).toBeGreaterThan(1000);
  await link.click();
  await expect(title(page)).toHaveText('Playground');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await expect(title(page)).toHaveText(HOME);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(from);
  expect(await page.evaluate(() => window.stayed), 'the page was loaded afresh').toBe(true);
});

test('the page being left stays up until the next has come', async ({ page }) => {
  const { asked, send } = await hold(page, SCRIPT);
  await page.goto('/home');
  await door(page).click();
  await asked;
  await page.waitForTimeout(300);
  await expect(title(page)).toHaveText(HOME);
  await expect(door(page)).toBeInViewport();
  send();
  await expect(title(page)).toHaveText('Playground');
});

test('a reader who has turned back by then is not taken there', async ({ page }) => {
  const { asked, send } = await hold(page, SCRIPT);
  await page.goto('/home');
  await door(page).click();
  await asked;
  await page.goBack();
  const came = page.waitForResponse(SCRIPT);
  send();
  await (await came).finished();
  await page.waitForTimeout(300);
  await expect(page).toHaveURL('/home');
  await expect(title(page)).toHaveText(HOME);
});

test('a link straight there shows the printed page while the script comes', async ({ page }) => {
  const { asked, send } = await hold(page, SCRIPT);
  const faults = [];
  page.on('pageerror', ({ message }) => faults.push(message));
  page.on('console', (line) => line.type() === 'error' && faults.push(line.text()));
  await page.goto('/playground');
  await asked;
  await expect(title(page)).toHaveText('Playground');
  await expect(page.getByRole('heading', { level: 2, name: 'Fool the decoder' })).toBeAttached();
  const theme = page.getByRole('button', { name: 'Switch to dark mode' });
  send();
  await expect(async () => {
    await theme.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark', { timeout: 500 });
  }).toPass();
  expect(faults, 'the page was not the one that was printed').toEqual([]);
});

test('a script that is lost on the way is a page load, not a blank page', async ({ page }) => {
  let lost = 0;
  await page.route(SCRIPT, (route) => {
    lost += 1;
    return lost === 1 ? route.abort() : route.continue();
  });
  await page.goto('/home');
  await door(page).click();
  await expect(title(page)).toHaveText('Playground');
  await expect.poll(() => lost).toBe(2);
});

for (const path of ['/figures', '/studio']) {
  test(`${path} has gone, and an old link to it opens on the work`, async ({ page }) => {
    await page.goto(path);
    await expect(title(page)).toHaveText('Work');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://ryukijano.github.io/work');
    await expect(page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'Work' })).toHaveClass(/is-active/);
    // The page works, and is not only its printed copy.
    await page.locator('.catalog__title').first().click();
    await expect(page).toHaveURL(/\/work\/[\w-]+$/);
  });
}

test('a page typed with a slash on the end is found', async ({ page, baseURL }) => {
  // Pages answers this with 404.html too, which sends the reader on before it shows.
  await page.route('**/work/xraybot/', async (route) => route.fulfill({ response: await route.fetch({ url: `${baseURL}/404.html` }), status: 404 }));
  const faults = [];
  page.on('pageerror', ({ message }) => faults.push(message));
  await page.goto('/work/xraybot/');
  await expect(page).toHaveURL('/work/xraybot');
  await expect(title(page)).toHaveText('Xraybot');
  expect(faults).toEqual([]);

  // A path that begins like the address of another site stays on this one.
  await page.route('**//elsewhere.example/x**', async (route) => route.fulfill({ response: await route.fetch({ url: `${baseURL}/404.html` }), status: 404 }));
  await page.goto(`${baseURL}//elsewhere.example/x/`);
  await expect(page).toHaveURL(`${baseURL}//elsewhere.example/x`);
});

for (const path of ['/studio/quantum-walk', '/work/nothing-of-the-kind']) {
  test(`${path} says that there is nothing there`, async ({ page, baseURL }) => {
    // GitHub Pages answers an unknown address with 404.html, and the preview
    // server does not, so it is given a hand.
    await page.route(`**${path}`, async (route) => route.fulfill({ response: await route.fetch({ url: `${baseURL}/404.html` }), status: 404 }));
    const faults = [];
    page.on('pageerror', ({ message }) => faults.push(message));
    await page.goto(path);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(title(page)).toHaveText('This path isn’t on the site.');
    expect(faults).toEqual([]);
  });
}
