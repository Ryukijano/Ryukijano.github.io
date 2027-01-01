/** The cat that lives on the pages: by mouse, by key, and for a reader who wants it still, or gone. */
import { expect, test } from '@playwright/test';

const cat = (page) => page.getByRole('button', { name: /^The cat\./ });
const drawn = (page) => page.locator('.cat canvas').nth(1);
/** Where it is in the page, which is where its button is. */
const place = async (page) => {
  const { x, y, width, height } = await cat(page).evaluate((el) => {
    const box = el.getBoundingClientRect();
    return { x: box.x, y: box.y + window.scrollY, width: box.width, height: box.height };
  });
  return { x: x + width / 2, y: y + height / 2 };
};
/** Waits until it has been in the same place for a moment. */
async function sits(page) {
  await expect(cat(page)).toBeVisible();
  let last = null;
  await expect.poll(async () => {
    const now = await place(page);
    const same = last && Math.hypot(now.x - last.x, now.y - last.y) < 0.5;
    last = now;
    return same;
  }, { intervals: [400], timeout: 15_000 }).toBe(true);
  return last;
}
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('is asleep on the name, and stays so, where nothing may move', async ({ page }) => {
  await page.goto('/');
  await expect(drawn(page)).toBeVisible();
  await expect(cat(page)).toHaveCount(0);
  const [asleep, name] = [await drawn(page).boundingBox(), await page.locator('h1').boundingBox()];
  expect(asleep.y).toBeLessThan(name.y);
  expect(asleep.y + asleep.height).toBeGreaterThan(name.y);
  await page.mouse.move(40, 400);
  await page.waitForTimeout(700);
  expect(await drawn(page).boundingBox()).toEqual(asleep);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test.describe('where things may move', () => {
  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'no-preference' }));

  test('it can be petted, and says what it does', async ({ page }) => {
    await page.goto('/');
    await sits(page);
    await cat(page).click();
    await expect(page.locator('.cat p')).toContainText('jumps in its head');
    await page.getByRole('link', { name: 'Mislead the cat' }).click();
    await expect(page).toHaveURL(/\/playground#cat$/);
  });

  test('it can be picked up and thrown, and comes down on something', async ({ page }) => {
    await page.goto('/');
    const from = await sits(page);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x - 30, from.y - 120, { steps: 6 });
    await page.waitForTimeout(150);
    const held = await place(page);
    expect(gap(held, { x: from.x - 30, y: from.y - 120 })).toBeLessThan(60);
    await page.mouse.move(from.x - 90, from.y - 200, { steps: 3 });
    await page.mouse.up();
    const to = await sits(page);
    expect(to.x).toBeLessThan(from.x);
    expect(to.y).toBeGreaterThan(from.y - 200);
  });

  test('it is steered by the arrow keys, and let go by Escape', async ({ page }) => {
    await page.goto('/');
    const from = await sits(page);
    await cat(page).focus();
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(300);
    await page.keyboard.up('ArrowLeft');
    const left = await sits(page);
    expect(left.x).toBeLessThan(from.x - 15);
    await page.keyboard.press('ArrowDown', { delay: 60 });
    const down = await sits(page);
    expect(down.y).toBeGreaterThan(from.y + 20);
    await page.keyboard.press('Escape');
    await expect(cat(page)).not.toBeFocused();
  });

  test('it comes along to the next page, and turns up where the reader has gone', async ({ page }) => {
    await page.goto('/');
    await sits(page);
    await page.getByRole('navigation').first().getByRole('link', { name: 'Research', exact: true }).click();
    await expect(page.locator('h1')).toHaveText(/Research/);
    await sits(page);
    await page.getByRole('heading', { level: 2, name: /^Peer/ }).evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect.poll(async () => {
      const box = await cat(page).boundingBox().catch(() => null);
      return Boolean(box && box.y > 0 && box.y < page.viewportSize().height);
    }, { timeout: 10_000 }).toBe(true);
  });
});

test.describe('where things may move, too', () => {
  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'no-preference' }));

  test('a pointer that rests on words is left alone, and one that rests on a picture is not, for long', async ({ page }) => {
    await page.goto('/');
    const from = await sits(page);
    const words = await page.locator('.hero__lede').boundingBox();
    await page.mouse.move(words.x + 0.5 * words.width, words.y + 0.5 * words.height);
    await page.waitForTimeout(2500);
    expect(gap(await place(page), from)).toBeLessThan(1);
    // It comes when it is called from bare paper or a picture, and then it sits.
    const sheet = await page.locator('.ink__sheet').first().boundingBox();
    await page.mouse.move(sheet.x + 0.15 * sheet.width, sheet.y + 0.97 * sheet.height);
    await expect.poll(async () => gap(await place(page), from), { timeout: 8_000 }).toBeGreaterThan(20);
    await sits(page);
  });

  test('it underlines the project it stands on, and Enter opens it', async ({ page }) => {
    await page.goto('/');
    await sits(page);
    const pick = page.locator('.pick').first();
    await pick.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.4));
    await expect(page.locator('a[data-under]')).toHaveCount(1, { timeout: 15_000 });
    const href = await page.locator('a[data-under]').getAttribute('href');
    await cat(page).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });
});

test('it can be put out, which is remembered, and let in again', async ({ page }) => {
  await page.goto('/');
  await expect(drawn(page)).toBeVisible();
  await page.getByRole('button', { name: 'Put the cat out' }).click();
  await expect(page.locator('.cat')).toHaveCount(0);
  await page.goto('/about');
  await expect(page.getByRole('button', { name: 'Let the cat in' })).toBeVisible();
  await expect(page.locator('.cat')).toHaveCount(0);
  await page.getByRole('button', { name: 'Let the cat in' }).click();
  await expect(drawn(page)).toBeVisible();
});

test('it keeps out of the feed', async ({ page }) => {
  await page.goto('/doomscroll');
  await expect(page.locator('h1')).toBeAttached();
  await expect(page.locator('.cat')).toHaveCount(0);
});

test('on its shelves it lands where it meant to, until it is told that gravity is weaker', async ({ page }) => {
  await page.goto('/playground');
  const band = page.locator('section[aria-labelledby="cat"]');
  const said = band.getByRole('status');
  await band.locator('.toy__shelves').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await expect(said).toHaveText('It knows how fast things fall.');
  // This also sets the pictures going, where they were still.
  const call = band.getByRole('button', { name: 'Call the cat' });
  await expect(async () => {
    await call.click();
    await expect(said).toContainText(/([1-9]) of \1 jumps? came down where it meant to/, { timeout: 4_000 });
  }).toPass({ timeout: 15_000 });
  await band.getByRole('slider').first().fill('60');
  await expect(said).toHaveText('It thinks gravity is 40% weaker than it is.');
  await expect(async () => {
    await call.click();
    await expect(said).toContainText('jump', { timeout: 4_000 });
  }).toPass({ timeout: 15_000 });
});
