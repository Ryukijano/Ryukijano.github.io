/** The page at /music: nothing is written on it, nothing sounds before a tap, and the scroll leads from picture to picture without an end. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { FILMS } from '../../src/music/films.js';

async function open(page) {
  await page.addInitScript(() => {
    globalThis.ears = [];
    const { connect } = AudioNode.prototype;
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to === this.context.destination) globalThis.ears.push(connect.call(this, this.context.createAnalyser()));
      return connect.call(this, to, ...rest);
    };
  });
  await page.goto('/music');
  await expect(seen(page)).toHaveCount(1);
}
const button = (page) => page.getByRole('button', { name: 'Music' });
/** The picture in front, whichever it is or by its name. */
const seen = (page, name) => page.locator(`#stage video${name ? `[poster$="/${name}.webp"]` : ''}[style*="z-index: 1"]`);
const heard = (page) =>
  page.evaluate(() => {
    const ear = globalThis.ears.at(-1);
    if (!ear) return 'nothing';
    const wave = new Float32Array(ear.fftSize);
    ear.getFloatTimeDomainData(wave);
    return ear.context.state === 'running' && Math.hypot(...wave) > 0.1 ? 'music' : ear.context.state;
  });

test('has nothing written on it', async ({ page }) => {
  await open(page);
  const written = await page.evaluate(() => {
    const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const found = [];
    while (words.nextNode()) {
      const { parentElement: el, data } = words.currentNode;
      const { width, height } = el.getBoundingClientRect();
      if (data.trim() && !['SCRIPT', 'NOSCRIPT'].includes(el.tagName) && width > 1 && height > 1) found.push(data.trim());
    }
    return found;
  });
  expect(written).toEqual([]);
});

test('has no WCAG A/AA violations, at rest or while it plays', async ({ page }) => {
  await open(page);
  for (const pressed of ['false', 'true']) {
    await expect(button(page)).toHaveAttribute('aria-pressed', pressed);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target.join(' '))])).toEqual([]);
    if (pressed === 'false') await button(page).click();
  }
});

test('is silent and still until a tap, and a second tap rests it where it is', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  const film = seen(page, 'palms');
  const paused = () => film.evaluate((el) => el.paused);
  const out = page.getByRole('link', { name: 'Back to the site' });
  expect(await heard(page)).toBe('nothing');
  expect(await paused()).toBe(true);
  await expect(out).toHaveCSS('opacity', '1');

  await page.locator('#feed').click();
  await expect(button(page)).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => heard(page)).toBe('music');
  await expect.poll(paused).toBe(false);
  await expect(out).toHaveCSS('opacity', '0');

  await page.locator('#feed').click();
  await expect(button(page)).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => heard(page)).toBe('suspended');
  expect(await paused()).toBe(true);
  await expect(out).toHaveCSS('opacity', '1');

  // It goes on, and doesn't begin again.
  await button(page).click();
  await expect.poll(() => heard(page)).toBe('music');
  expect(await page.evaluate(() => globalThis.ears.length)).toBe(1);
});

test('leads from one picture to the next, and round again', async ({ page }) => {
  await open(page);
  await page.keyboard.press('ArrowDown');
  await expect(seen(page, FILMS[1][0])).toHaveCount(1);
  await expect.poll(() => heard(page)).toBe('music');
  await page.locator('#feed').evaluate((el, k) => el.scrollTo({ top: k * el.clientHeight, behavior: 'instant' }), FILMS.length - 1);
  await expect(seen(page, FILMS.at(-1)[0])).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await expect(seen(page, FILMS[0][0])).toHaveCount(1);
  // Only the pictures near by are kept.
  expect(await page.locator('#stage video').count()).toBeLessThanOrEqual(5);
});

test('goes one picture on for a notch of the wheel, and as many as there are quick presses', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  await page.mouse.move(100, 300);
  await page.mouse.wheel(0, 100);
  await expect(seen(page, FILMS[1][0])).toHaveCount(1);
  for (let k = 0; k < 3; k++) await page.keyboard.press('ArrowDown');
  await expect(seen(page, FILMS[4][0])).toHaveCount(1);
  await expect.poll(() => page.locator('#feed').evaluate((el) => el.scrollTop / el.clientHeight)).toBeCloseTo(4, 1);
});

test('draws nothing at rest, also where a picture is no whole number of pixels high', async ({ page }) => {
  await page.addInitScript(() => {
    globalThis.frames = 0;
    const ask = globalThis.requestAnimationFrame;
    globalThis.requestAnimationFrame = (draw) => ask((time) => (globalThis.frames++, draw(time)));
  });
  await open(page);
  await page.addStyleTag({ content: '#feed { bottom: auto; height: 600.6px; }' });
  await page.locator('#feed').evaluate((el) => el.children[10].scrollIntoView({ behavior: 'instant' }));
  await expect(seen(page, FILMS[10][0])).toHaveCount(1);
  const frames = () => page.evaluate(() => globalThis.frames);
  await expect.poll(async () => -(await frames()) + (await page.waitForTimeout(300), await frames()), { timeout: 10_000 }).toBe(0);
});

test('takes a key held down for one press', async ({ page }) => {
  await open(page);
  for (let k = 0; k < 4; k++) await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  await expect(button(page)).toHaveAttribute('aria-pressed', 'true');
});

test('is silent out of sight, and at rest for whoever comes back to it', async ({ page }) => {
  await open(page);
  await button(page).click();
  await expect.poll(() => heard(page)).toBe('music');
  const see = (hidden) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await see(true);
  await expect.poll(() => heard(page)).toBe('suspended');
  await see(false);
  await expect.poll(() => heard(page)).toBe('music');
  // The browser may keep the page as it is left.
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await expect.poll(() => heard(page)).toBe('suspended');
  await expect(button(page)).toHaveAttribute('aria-pressed', 'false');
});

test('keeps its pictures still for whoever wants stillness, and plays all the same', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await button(page).click();
  await expect.poll(() => heard(page)).toBe('music');
  const paused = () => seen(page).evaluate((el) => el.paused);
  expect(await paused()).toBe(true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(paused).toBe(false);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(paused).toBe(true);
});

test('shows its pictures also where nothing can sound', async ({ page }) => {
  await page.addInitScript(() => delete globalThis.AudioContext);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/music');
  await page.keyboard.press('ArrowDown');
  await expect(seen(page, FILMS[1][0])).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('is reached from the site, and leads back to where the reader was', async ({ page }) => {
  await page.goto('/playground');
  const link = page.getByRole('link', { name: 'From one sunset to the next' });
  await link.scrollIntoViewIfNeeded();
  const place = () => page.evaluate(() => Math.round(window.scrollY));
  const before = await place();
  expect(before).toBeGreaterThan(100);
  await link.click();
  await expect(page).toHaveURL('/music');
  await expect(seen(page)).toHaveCount(1);
  await page.getByRole('link', { name: 'Back to the site' }).click();
  await expect(page).toHaveURL('/playground');
  await expect.poll(place).toBe(before);
});

test('leads to the front page from a tab of its own', async ({ page, baseURL }) => {
  // As if the link had been opened in a new tab. Really doing that now and then leaves the test browser
  // with a tab that has its document and never goes on.
  await page.goto('/music', { referer: `${baseURL}/playground` });
  expect(await page.evaluate(() => document.referrer)).toBe(`${baseURL}/playground`);
  await page.getByRole('link', { name: 'Back to the site' }).click();
  await expect(page).toHaveURL('/');
});
