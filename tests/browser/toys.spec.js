/** The memory, the driver and the cloth on /playground: by mouse, by key and by thumb. */
import { expect, test } from '@playwright/test';

const band = (page, id) => page.locator(`section[aria-labelledby="${id}"]`);
const verdict = (page, id) => band(page, id).locator('.toy__verdict, .toy__result');

test.describe('the memory', () => {
  test('stands finished for a reader who asked for stillness, and takes another wipe', async ({ page }) => {
    await page.goto('/playground');
    await band(page, 'memory').scrollIntoViewIfNeeded();
    await page.locator('.toy__sheet').scrollIntoViewIfNeeded();
    await expect(verdict(page, 'memory')).toHaveText('It settled on the computer in the field.');
    await expect(page.locator('.toy__found video')).toHaveCount(0);
    await page.getByRole('button', { name: 'Wipe one for me' }).click();
    await expect(verdict(page, 'memory')).toHaveText('It settled on the red gates.');
    await page.getByRole('button', { name: 'Clean sheet' }).click();
    await expect(page.locator('.toy__found')).toHaveCount(0);
    await expect(verdict(page, 'memory')).toBeEmpty();
  });

  test('finds a sunset for pink over gold, and the sunset moves', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/playground');
    const sheet = page.locator('.toy__sheet');
    await sheet.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    for (const [ink, y] of [['Pink', 0.3], ['Gold', 0.52]]) {
      await page.getByRole('button', { name: ink, exact: true }).click();
      const { x, y: top, width, height } = await sheet.boundingBox();
      await page.mouse.move(x + 0.1 * width, top + y * height);
      await page.mouse.down();
      await page.mouse.move(x + 0.9 * width, top + y * height, { steps: 8 });
      await page.mouse.up();
    }
    await expect(verdict(page, 'memory')).toHaveText('Add another colour, or wait.');
    await expect(verdict(page, 'memory')).toHaveText('It settled on the sunset.', { timeout: 15_000 });
    await expect(page.locator('.toy__found video')).toHaveCount(1);
  });
});

/** The colour of a canvas at a place on it, as shares. */
const pixel = (canvas, x, y) => canvas.evaluate((el, [u, v]) => [...el.getContext('2d').getImageData(Math.round(u * el.width), Math.round(v * el.height), 1, 1).data], [x, y]);

test('the memory keeps the first colour while a second is fetched, and can be wiped by key', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/playground');
  const sheet = page.locator('.toy__sheet');
  await sheet.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const pick = (name) => band(page, 'memory').getByRole('button', { name, exact: true });
  const wipe = async (y) => {
    const box = await sheet.boundingBox();
    await page.mouse.move(box.x + 0.2 * box.width, box.y + y * box.height);
    await page.mouse.down();
    await page.mouse.move(box.x + 0.8 * box.width, box.y + y * box.height, { steps: 6 });
    await page.mouse.up();
  };
  await pick('Pink').click();
  await wipe(0.25);
  await page.waitForTimeout(1500);
  await pick('Gold').click();
  await page.waitForTimeout(1500);
  await wipe(0.55);
  expect((await pixel(sheet.locator('canvas'), 0.5, 0.25)).slice(0, 3)).toEqual([0xd0, 0x70, 0x90]);
  await page.getByRole('button', { name: 'Clean sheet' }).click();
  await pick('Blue').press('Enter');
  await pick('Green').press('Enter');
  expect((await pixel(sheet.locator('canvas'), 0.5, 0.2)).slice(0, 3)).toEqual([0x23, 0x48, 0xc8]);
  await expect(verdict(page, 'memory')).toHaveText(/^It settled on/, { timeout: 15_000 });
});

test('a wipe made while the memory is still on its own starts on a clean sheet, and says nothing of it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('**/memory.webp', () => {});
  await page.goto('/playground');
  const sheet = page.locator('.toy__sheet');
  await sheet.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await expect(verdict(page, 'memory')).toHaveText('Remembering.');
  await band(page, 'memory').getByRole('button', { name: 'Red', exact: true }).click();
  await expect(verdict(page, 'memory')).toHaveText('Remembering.');
  const box = await sheet.boundingBox();
  await page.mouse.move(box.x + 0.2 * box.width, box.y + 0.5 * box.height);
  await page.mouse.down();
  await page.mouse.move(box.x + 0.8 * box.width, box.y + 0.5 * box.height, { steps: 6 });
  await expect(verdict(page, 'memory')).toHaveText('');
  const inks = await sheet.locator('canvas').evaluate((el) => {
    const { data } = el.getContext('2d').getImageData(0, 0, el.width, el.height);
    const found = new Set();
    for (let k = 0; k < data.length; k += 4) if (data[k + 3]) found.add(data.slice(k, k + 3).join());
    return [...found];
  });
  expect(inks).toHaveLength(1);
});

test('the cloth and the track change ink with the page, where motion is off too', async ({ page }) => {
  await page.goto('/playground');
  const cloth = page.locator('.toy__canvas--cloth');
  await cloth.scrollIntoViewIfNeeded();
  // The edge of the cloth is drawn in solid ink.
  const edge = () => cloth.evaluate((el) => {
    const { data } = el.getContext('2d').getImageData(Math.round((47 / 72) * el.width), el.height >> 1, 1, 1);
    return [...data.subarray(0, 3)];
  });
  expect(await edge()).toEqual([26, 35, 126]);
  await page.locator('.site-nav__theme').click();
  await expect.poll(edge).toEqual([239, 233, 220]);
});

test.describe('the driver', () => {
  test('parks for what it’s first paid, and drives once the track pays', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.toy__track').scrollIntoViewIfNeeded();
    await expect(verdict(page, 'driver')).toHaveText('It earned full pay. It never left the start line.');
    await page.getByRole('button', { name: 'Stay near the middle' }).click();
    await expect(verdict(page, 'driver')).toContainText('paid for nothing');
    await page.getByRole('button', { name: 'Stay on the road' }).click();
    await page.getByRole('button', { name: 'Get round the track' }).click();
    await expect(page.getByRole('button', { name: 'Get round the track' })).toHaveAttribute('aria-pressed', 'true');
    await expect(verdict(page, 'driver')).toContainText('That’s a driver.');
  });

  test('learns with the track out of sight, and says so', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto('/playground');
    await page.locator('.toy__track').scrollIntoViewIfNeeded();
    await expect(verdict(page, 'driver')).toContainText('It never left the start line.');
    await page.evaluate(() => scrollBy(0, document.querySelector('.toy__track').getBoundingClientRect().bottom + 8));
    await page.getByRole('button', { name: 'Get round the track' }).click();
    await expect(verdict(page, 'driver')).toHaveText(/^\d\.\d laps/);
  });

  test('a payment looks different once it’s off, with the pointer still on it', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'a finger doesn’t hover');
    await page.goto('/playground');
    const middle = page.getByRole('button', { name: 'Stay near the middle' });
    const fill = () => middle.evaluate((el) => getComputedStyle(el).backgroundColor);
    const on = await fill();
    await middle.click();
    await expect(middle).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(fill).not.toBe(on);
  });
});

test.describe('the cloth', () => {
  test('gives up both factors at sixty, by key and by hand', async ({ page }) => {
    await page.goto('/playground');
    const rule = band(page, 'factor').getByRole('slider');
    await rule.focus();
    for (let k = 47; k < 60; k += 1) await page.keyboard.press('ArrowRight');
    await expect(verdict(page, 'factor')).toContainText('11\u00a0×\u00a013\u00a0=\u00a0143');
    const cloth = page.locator('.toy__canvas--cloth');
    await cloth.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const { x, y, width, height } = await cloth.boundingBox();
    await page.mouse.move(x + 0.3 * width, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + (30.2 / 72) * width, y + height / 2, { steps: 6 });
    await page.mouse.up();
    await expect(rule).toHaveValue('30');
    await expect(verdict(page, 'factor')).toContainText('only in every second row');
  });
});

test.describe('by thumb', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('a swipe up or down goes past the cloth and the sheet, and one across takes hold', async ({ page }) => {
    await page.goto('/playground');
    const touch = await page.context().newCDPSession(page);
    const swipe = async (box, [x0, y0], [x1, y1]) => {
      const at = (k) => [{ x: box.x + box.width * (x0 + (x1 - x0) * k), y: box.y + box.height * (y0 + (y1 - y0) * k) }];
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
      for (let k = 1; k <= 8; k += 1) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(k / 8) });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const cloth = page.locator('.toy__canvas--cloth');
    await cloth.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const before = await page.evaluate(() => scrollY);
    await swipe(await cloth.boundingBox(), [0.3, 0.9], [0.34, 0.1]);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 50);
    const rule = band(page, 'factor').getByRole('slider');
    await expect(rule).toHaveValue('47');
    await cloth.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await swipe(await cloth.boundingBox(), [0.3, 0.5], [0.8334, 0.55]);
    await expect(rule).toHaveValue('60');

    const sheet = page.locator('.toy__sheet');
    await sheet.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(verdict(page, 'memory')).toContainText('the computer in the field');
    await swipe(await sheet.boundingBox(), [0.5, 0.8], [0.52, 0.3]);
    await expect(verdict(page, 'memory')).toContainText('the computer in the field');
    await sheet.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await swipe(await sheet.boundingBox(), [0.1, 0.3], [0.9, 0.34]);
    await expect(verdict(page, 'memory')).toHaveText('Add another colour, or wait.');
  });
});
