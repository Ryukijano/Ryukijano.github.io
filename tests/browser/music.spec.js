/** The feed's music: none until it is asked for, opened up by the scroll, and never over a film's own sound or from a page out of sight. */
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const FILM = JSON.parse(readFileSync('public/gateway.json', 'utf8')).finds.find(({ film }) => film);

/** An ear on whatever the page plays, and the scripts it has asked for. */
async function listen(page, finds = []) {
  const scripts = [];
  page.on('request', (request) => request.resourceType() === 'script' && scripts.push(new URL(request.url()).pathname));
  await page.route(/^https:\/\//, (route) => (route.request().url().includes('/embed/') ? route.fulfill({ contentType: 'text/html', body: '<body>' }) : route.abort()));
  await page.route('**/gateway.json', (route) => route.fulfill({ json: { finds } }));
  await page.addInitScript(() => {
    globalThis.ears = [];
    const { connect } = AudioNode.prototype;
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to === this.context.destination) globalThis.ears.push(connect.call(this, this.context.createAnalyser()));
      return connect.call(this, to, ...rest);
    };
  });
  return scripts;
}
const heard = (page) =>
  page.evaluate(() => {
    const ear = globalThis.ears.at(-1);
    if (!ear) return 'nothing';
    const wave = new Float32Array(ear.fftSize);
    ear.getFloatTimeDomainData(wave);
    return ear.context.state === 'running' && Math.hypot(...wave) > 0.1 ? 'music' : ear.context.state;
  });
const bars = (page) => page.locator('.reel__music').first().evaluate((button) => [...button.querySelectorAll('path')].filter((bar) => !bar.getAttribute('d').endsWith('v-1')).length);
const music = (page, card = page.locator('.reel').first()) => card.getByRole('button', { name: 'Music' });

test('there is none until the reader asks, turning cards opens it up, and it ends with the feed', async ({ page }) => {
  const scripts = await listen(page);
  await page.goto('/doomscroll');
  await expect(music(page)).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  expect(await heard(page)).toBe('nothing');
  expect(scripts.filter((path) => /track|band/.test(path))).toEqual([]);

  await music(page).click();
  await expect(music(page)).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => heard(page)).toBe('music');
  await expect.poll(() => bars(page)).toBe(2);
  for (const k of [1, 2]) {
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('.reel').nth(k)).toBeInViewport({ ratio: 0.95 });
  }
  await expect.poll(() => bars(page), { timeout: 8000 }).toBeGreaterThan(3);

  await page.getByRole('switch', { name: 'Doomscroll' }).click();
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Doomscroll');
  await expect.poll(() => heard(page)).toBe('closed');
  await page.goBack();
  await expect(music(page)).toHaveAttribute('aria-pressed', 'false');
});

test('its button is off until the page can hear a press', async ({ page }) => {
  await listen(page);
  await page.route('**/assets/FeedPage-*.js', async (route) => {
    await new Promise((go) => setTimeout(go, 1500));
    await route.continue();
  });
  await page.goto('/doomscroll', { waitUntil: 'commit' });
  await expect(music(page)).toBeVisible();
  await expect(music(page)).toBeDisabled();
  await expect(music(page)).toBeEnabled();
  await music(page).click();
  await expect(music(page)).toHaveAttribute('aria-pressed', 'true');
});

test('a second press ends it', async ({ page }) => {
  await listen(page);
  await page.goto('/doomscroll');
  await music(page).click();
  await expect.poll(() => heard(page)).toBe('music');
  await music(page).click();
  await expect(music(page)).toHaveAttribute('aria-pressed', 'false');
  expect(await bars(page)).toBe(0);
  await expect.poll(() => heard(page)).toBe('closed');
});

test('it waits while the page is out of sight', async ({ page }) => {
  await listen(page);
  await page.goto('/doomscroll');
  await music(page).click();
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
});

test('it has ended for whoever comes back to a page the browser kept', async ({ page }) => {
  await listen(page);
  await page.goto('/doomscroll');
  await music(page).click();
  await expect.poll(() => heard(page)).toBe('music');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await expect(music(page)).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => heard(page)).toBe('closed');
});

test('it gives way to a film’s own sound, and comes back after it', async ({ page }) => {
  await listen(page, [FILM]);
  await page.goto('/doomscroll');
  const card = page.locator('.reel--out').first();
  await expect(card).toBeAttached();
  await card.evaluate((el) => el.parentElement.scrollTo({ top: el.offsetTop, behavior: 'instant' }));
  await music(page, card).click();
  await expect.poll(() => heard(page)).toBe('music');
  await card.getByRole('button', { name: /^Play: / }).click();
  await expect(card.locator('iframe')).toBeVisible();

  /** What YouTube's player says about itself, as it says it. */
  const say = async (info) => {
    const frame = await card.locator('iframe').elementHandle().then((el) => el.contentFrame());
    await frame.evaluate((news) => parent.postMessage(JSON.stringify({ event: 'infoDelivery', info: news }), '*'), info);
  };
  await say({ muted: true, volume: 100, playerState: 3 });
  await say({ playerState: 1 });
  await page.waitForTimeout(700);
  expect(await heard(page)).toBe('music');
  await say({ muted: false, volume: 100 });
  await expect.poll(() => heard(page)).toBe('suspended');
  await say({ playerState: 2 });
  await expect.poll(() => heard(page)).toBe('music');
  await say({ playerState: 1 });
  await expect.poll(() => heard(page)).toBe('suspended');
  await page.keyboard.press('ArrowDown');
  await expect(card.locator('iframe')).toHaveCount(0);
  await expect.poll(() => heard(page)).toBe('music');
});

test('without its scripts the button goes back to off', async ({ page }) => {
  await listen(page);
  await page.goto('/doomscroll');
  await page.route('**/track-*.js', (route) => route.abort());
  await music(page).click();
  await expect(music(page)).toHaveAttribute('aria-pressed', 'false');
});

test('its button is in the same corner on every card', async ({ page }) => {
  await listen(page, [FILM]);
  await page.goto('/doomscroll');
  await expect(page.locator('.reel--out').first()).toBeAttached();
  const gaps = await page.locator('.reel').evaluateAll((cards) => cards.map((card) => Math.round(card.getBoundingClientRect().right - card.querySelector('.reel__music').getBoundingClientRect().right)));
  expect(new Set(gaps).size).toBe(1);
});
