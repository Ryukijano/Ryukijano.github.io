/** The robot on /work/xraybot: by mouse, by key, by thumb, and when it is left (src/components/XRay.jsx). */
import { expect, test } from '@playwright/test';
import { XRAY } from '../../src/xray/words.js';

const PAGE = '/work/xraybot';
const sheet = (page) => page.locator('.xray__sheet');
const live = (page) => page.locator('.xray__sheet > canvas.is-drawn');
const says = (page) => page.locator('.xray__says');
const ask = (page, name) => page.locator('.xray').getByRole('button', { name, exact: true });
const SLOW = { timeout: 20_000 };

/** Opens the page with the robot in the middle of it. Counts the pictures drawn on any WebGL canvas, and keeps what goes wrong. */
async function open(page, { motion = false } = {}) {
  const wrong = [];
  page.on('pageerror', (error) => wrong.push(error.message));
  await page.addInitScript(() => {
    globalThis.drawn = 0;
    const own = WebGL2RenderingContext.prototype.drawElementsInstanced ? ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'] : [];
    for (const name of own) {
      const was = WebGL2RenderingContext.prototype[name];
      WebGL2RenderingContext.prototype[name] = function count(...args) { if (this.canvas.closest?.('.xray')) globalThis.drawn += 1; return was.apply(this, args); };
    }
  });
  if (motion) await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(PAGE);
  await sheet(page).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  return wrong;
}
/** Motion takes long without a graphics card, and longer the larger the picture. */
const small = async (page) => { if (page.viewportSize().width > 1000) await page.setViewportSize({ width: 960, height: 600 }); };
/** Until it has drawn nothing for a while. */
const rest = (page) => expect.poll(async () => {
  const before = await page.evaluate(() => globalThis.drawn);
  await page.waitForTimeout(400);
  return (await page.evaluate(() => globalThis.drawn)) - before;
}, { timeout: 30_000 }).toBe(0);

test('is a still until it is asked, and then answers at once and holds', async ({ page }) => {
  const wrong = await open(page);
  await expect(says(page)).toHaveText('The network, 295 numbers');
  await expect(live(page)).toHaveCount(0);
  // The strip is there before the robot is.
  expect(await page.locator('.xray__strip').evaluate((el) => el.getContext('2d').getImageData(0, 0, el.width, el.height).data.some((v) => v))).toBe(true);
  await ask(page, 'Hand').focus();
  await page.keyboard.press('Enter');
  await expect(live(page)).toBeVisible(SLOW);
  await expect(ask(page, 'Hand')).toHaveAttribute('aria-pressed', 'true');
  await expect(says(page)).toHaveText(/^Gripper, \d\.\d cm open$/);
  await expect(page.locator('.xray [role="status"]')).toHaveText(/^Gripper/);
  await expect(page.locator('.xray__reads')).toContainText('its last few answers');
  const before = await page.evaluate(() => globalThis.drawn);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => globalThis.drawn), 'it moved without being asked').toBe(before);
  await page.keyboard.press('Enter');
  await expect(says(page)).toHaveText('The network, 295 numbers');
  expect(wrong).toEqual([]);
});

test('goes where the pointer is, stands still after it, and is left without a word', async ({ page }) => {
  test.slow();
  await small(page);
  const wrong = await open(page, { motion: true });
  await expect(live(page)).toBeVisible(SLOW);
  const { x, y, width, height } = await sheet(page).boundingBox();
  await page.mouse.move(x + 0.47 * width, y + 0.56 * height);
  await expect(says(page)).toHaveText(/^Computer, [\d,]+ network runs$/, SLOW);
  await rest(page);
  // Scrolling past a picture that has nothing to do gives it nothing to do.
  const before = await page.evaluate(() => globalThis.drawn);
  for (const by of [60, 60, -120]) await page.evaluate((d) => scrollBy(0, d), by);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => globalThis.drawn)).toBe(before);
  await ask(page, 'Elbow').click();
  await page.locator('.next a').evaluate((el) => el.click());
  await expect(page.locator('.xray')).toHaveCount(0);
  await page.goBack();
  await expect(live(page)).toBeVisible(SLOW);
  expect(wrong).toEqual([]);
});

test('ends its move and agrees with its words when the pictures are paused', async ({ page }) => {
  test.slow();
  await small(page);
  const wrong = await open(page, { motion: true });
  await expect(live(page)).toBeVisible(SLOW);
  await ask(page, 'Hand').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(says(page)).toHaveText(/^Gripper/);
  await expect(live(page)).toBeVisible();
  await rest(page);
  expect(wrong).toEqual([]);
});

test('stops while it is out of sight, and moves again once it is back', async ({ page }) => {
  test.slow();
  await small(page);
  await open(page, { motion: true });
  await expect(live(page)).toBeVisible(SLOW);
  await ask(page, 'Computer').click();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  const before = await page.evaluate(() => globalThis.drawn);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => globalThis.drawn), 'it went on out of sight').toBe(before);

  await sheet(page).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await rest(page);
  await expect(page.locator('.xray [role="status"]')).toHaveText(/^Computer/);
  await ask(page, 'Hand').click();
  await rest(page);
  await expect(page.locator('.xray [role="status"]')).toHaveText(/^Gripper/);
  await expect(page.locator('.xray__reads'), 'it was put there').toContainText('over the last four seconds it moved');
});

test('moves, not jumps, when it was scrolled away from before anyone touched it', async ({ page }) => {
  test.slow();
  await small(page);
  await open(page, { motion: true });
  await expect(live(page)).toBeVisible(SLOW);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  await sheet(page).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(500);
  await ask(page, 'Hand').click();
  await rest(page);
  await expect(page.locator('.xray [role="status"]')).toHaveText(/^Gripper/);
  await expect(page.locator('.xray__reads'), 'it was put there').toContainText('over the last four seconds it moved');
});

test('ends a move that was scrolled away from, and answers a button while it is out of sight', async ({ page }) => {
  test.slow();
  await small(page);
  const wrong = await open(page, { motion: true });
  await expect(live(page)).toBeVisible(SLOW);
  await ask(page, 'Computer').click();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(300);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.xray [role="status"]')).toHaveText(/^Computer/, SLOW);

  await page.reload();
  await page.locator('.xray__row').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.evaluate(() => scrollBy(0, 20));
  await ask(page, 'Hand').evaluate((el) => el.click());
  await expect(says(page)).toHaveText(/^Gripper/, SLOW);
  expect(wrong).toEqual([]);
});

test('takes as much room whatever is in the lens', async ({ page }, { project }) => {
  await open(page);
  for (const width of project.name === 'mobile' ? [320, 360, 390, 820] : [900, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const heights = new Set();
    for (const word of Object.values(XRAY.asks)) {
      await ask(page, word).click();
      await expect(ask(page, word)).toHaveAttribute('aria-pressed', 'true');
      await expect(live(page)).toBeVisible(SLOW);
      heights.add(await page.locator('.xray').evaluate((el) => Math.round(el.getBoundingClientRect().height)));
    }
    // Nor do the longest words of each kind take more than is kept for them.
    for (const [place, words] of Object.entries({
      '.xray__says': [XRAY.says.computer(123456), XRAY.says.cameras(-24), XRAY.says.shoulder(142), XRAY.says.battery(), XRAY.nothing],
      '.xray__told + dd': ['hold', 'reach', 'rest', 'show'].map((mode) => XRAY.whence(1, mode)),
      '.xray__reads > :last-child dd + dd': [XRAY.lines('shoulder'), XRAY.lines('shoulder', true)],
    })) for (const text of words) heights.add(await page.locator(place).first().evaluate((el, now) => {
      const was = el.textContent;
      el.textContent = now;
      const tall = Math.round(el.closest('.xray').getBoundingClientRect().height);
      el.textContent = was;
      return tall;
    }, text));
    expect([...heights], `at ${width}`).toHaveLength(1);
  }
});

test('comes back after the graphics card was taken away, and is a picture without one', async ({ page }) => {
  const wrong = await open(page);
  await ask(page, 'Computer').click();
  await expect(live(page)).toBeVisible(SLOW);
  await live(page).evaluate((el) => el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await expect(live(page)).toHaveCount(0);
  await expect(live(page)).toBeVisible(SLOW);
  await expect(says(page)).toHaveText(/^Computer/);

  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, { apply: (was, el, args) => (args[0] === 'webgl2' ? null : Reflect.apply(was, el, args)) }); });
  await page.reload();
  await sheet(page).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await ask(page, 'Hand').click();
  await expect(page.locator('.xray__reads')).toHaveCount(0);
  await expect(page.locator('.xray .caption')).not.toContainText('three readings');
  await expect(page.locator('.xray .caption')).toBeFocused();
  await expect(sheet(page).getByRole('img')).toBeVisible();
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  await expect(sheet(page).getByRole('img')).toBeVisible();
  expect(wrong).toEqual([]);
});

test.describe('by thumb', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('a swipe up scrolls the page, one across takes the lens, and two fingers are left alone', async ({ page }) => {
    await open(page);
    const touch = await page.context().newCDPSession(page);
    const send = (type, ...points) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
    const scrolled = () => page.evaluate(() => scrollY);
    const from = await scrolled();
    await send('touchStart', [200, 600]);
    for (let k = 1; k <= 8; k += 1) await send('touchMove', [200 + k, 600 - 40 * k]);
    await send('touchEnd');
    await expect.poll(scrolled).toBeGreaterThan(from + 50);
    // The page runs on for a moment after the finger has left it.
    await expect.poll(async () => { const was = await scrolled(); await page.waitForTimeout(150); return (await scrolled()) - was; }).toBe(0);
    await expect(live(page)).toHaveCount(0);

    await sheet(page).evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const { x, y, width, height } = await sheet(page).boundingBox();
    const at = await scrolled();
    const low = y + 0.72 * height;
    await send('touchStart', [x + 0.2 * width, low]);
    for (let k = 1; k <= 8; k += 1) await send('touchMove', [x + (0.2 + 0.035 * k) * width, low + 3 * k]);
    await send('touchEnd');
    await expect(says(page)).toHaveText(/^Computer/, SLOW);
    expect(await scrolled()).toBe(at);

    const words = await says(page).textContent();
    await send('touchStart', [x + 100, y + 100]);
    await send('touchStart', [x + 100, y + 100], [x + 200, y + 200]);
    await page.waitForTimeout(500);
    for (let k = 1; k <= 4; k += 1) await send('touchMove', [x + 100 - 8 * k, y + 100], [x + 200 + 8 * k, y + 200]);
    await send('touchEnd');
    await expect(says(page)).toHaveText(words);
  });
});
