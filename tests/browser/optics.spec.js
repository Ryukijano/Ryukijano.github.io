/** The black areas with a live picture in them, on the pages that show them. */
import { expect, test } from '@playwright/test';
import { OPTICS, OPTIC_FOR } from '../../src/data/optics.js';
import { PRINTS } from '../../src/data/prints.js';
import { SHOWN } from '../../src/optics/water.js';

const PAGES = [...Object.entries(OPTIC_FOR).map(([slug, id]) => [id, `/work/${slug}`]), ['water', '/playground']];
const optic = (page, id) => page.locator(`.optic:not(.optic--strip):has([data-optic="${id}"])`);

test.describe('under reduced motion', () => {
  for (const [id, route] of PAGES) {
    test(`${id} is a still until its rule is moved, then shows that value and holds`, async ({ page }) => {
      const wrong = [];
      page.on('pageerror', (error) => wrong.push(error.message));
      await page.goto(route);
      const own = optic(page, id);
      await own.scrollIntoViewIfNeeded();
      const reads = own.locator('.toy__result');
      await expect(reads).toHaveText(OPTICS[id].reads);
      await expect(own.locator('.optic__void canvas')).toHaveCount(0);

      await own.getByRole('slider').press('ArrowRight');
      const canvas = own.locator('.optic__void canvas.is-drawn');
      await expect(canvas).toBeVisible({ timeout: 20_000 });
      await expect(reads).not.toHaveText(OPTICS[id].reads);
      // Back where it was, it measures what the still's words say: they are the program's own.
      await own.getByRole('slider').press('ArrowLeft');
      await expect(reads).toHaveText(OPTICS[id].reads, { timeout: 15_000 });
      const a = await canvas.screenshot();
      await page.waitForTimeout(500);
      expect((await canvas.screenshot()).equals(a), 'it moved without being asked').toBe(true);
      expect(wrong).toEqual([]);
    });
  }

  test('every picture has its turn at the far end of the water', async ({ page }) => {
    await page.goto('/playground');
    const own = optic(page, 'water');
    await own.scrollIntoViewIfNeeded();
    const came = new Set();
    page.on('response', async (r) => {
      const print = r.url().match(/prints\/(\w+)\.webp$/)?.[1];
      if (print && r.ok()) came.add(print);
    });
    await own.getByRole('slider').press('ArrowRight');
    await expect(own.locator('.optic__void canvas.is-drawn')).toBeVisible({ timeout: 20_000 });
    const all = [...Object.keys(PRINTS), 'cat'];
    // Two sets ahead of the one that shows are fetched, and each turn fetches one more.
    for (let sets = 3; sets <= SHOWN.length; sets += 1) {
      await expect.poll(() => came.size, { timeout: 15_000 }).toBeGreaterThanOrEqual(SHOWN.slice(0, sets).flat().length - 1);
      await own.getByRole('button', { name: 'Other prints' }).click();
    }
    // The page opens on one of them, which it already had.
    await expect.poll(() => all.filter((id) => !came.has(id))).toEqual(['harbour']);
  });
});

test.describe('left to play', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the cloth runs on the home page, and Pause holds it', async ({ page }) => {
    await page.goto('/home');
    const own = optic(page, 'cloth');
    await own.scrollIntoViewIfNeeded();
    await expect(own.locator('.optic__void canvas.is-drawn')).toBeVisible({ timeout: 20_000 });
    const reads = own.locator('.toy__result');
    const step = async () => Number((await reads.textContent()).match(/Step (\d+)/)[1]);
    const from = await step();
    await expect.poll(step, { timeout: 20_000 }).not.toBe(from);
    await own.getByRole('button', { name: 'Pause' }).click();
    await page.waitForTimeout(300);
    const held = await reads.textContent();
    await page.waitForTimeout(600);
    expect(await reads.textContent()).toBe(held);
  });

  test('a finger across still water leaves a wave', async ({ page }) => {
    await page.goto('/playground');
    const own = optic(page, 'water');
    await own.locator('.optic__void').scrollIntoViewIfNeeded();
    await expect(own.locator('.optic__void canvas.is-drawn')).toBeVisible({ timeout: 20_000 });
    await own.getByRole('slider').fill('0');
    await expect(own.locator('.toy__result')).toContainText(/leans|flat/);
    const { x, y, width, height } = await own.locator('.optic__void').boundingBox();
    await page.mouse.move(x + width * 0.3, y + height * 0.8);
    await page.mouse.down();
    await page.mouse.move(x + width * 0.6, y + height * 0.85, { steps: 8 });
    await page.mouse.up();
    await expect(own.locator('.toy__result')).toContainText(/leans [1-9]/, { timeout: 15_000 });
  });

  test('without WebGL the still stays, and there is no rule to move', async ({ page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto('/work/cuda-blackwell-labs');
    const own = optic(page, 'corridor');
    await own.scrollIntoViewIfNeeded();
    await expect(own.getByRole('slider')).toHaveCount(0);
    await expect(own.locator('.optic__void canvas')).toHaveCount(0);
    await expect(own.locator('img')).toBeVisible();
    await expect(own.locator('.caption')).toContainText('273 GB/s');
  });
});
