/** The light on the paper: text reads on it, it moves, it stops when asked, it is left behind. */
import { expect, test } from '@playwright/test';

const lit = (page) => expect(page.locator('.lamp').first()).toHaveAttribute('data-lit', '');
const pixels = (page) => page.locator('.lamp').first().evaluate((el) => {
  el.lamp.photograph({});
  return el.toDataURL();
});

/**
 * The least contrast each line of text over any light on the page ever has. The colours
 * take twenty seconds to go by: every second of that is drawn on the paper,
 * settled and flaring, with the pointer on it and off, and every line is read
 * against the worst pixel behind it. Large type is allowed 3:1, so its figure is
 * scaled to be held to 4.5 with the rest.
 */
const readings = (page) => page.evaluate(() => {
  const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const luminance = (r, g, b) => 0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255);
  const sheet = document.createElement('canvas');
  const paint = sheet.getContext('2d', { willReadFrequently: true });
  const worst = {};
  // What lies over a picture's own foot has no text on it.
  for (const lamp of document.querySelectorAll('.lamp:not(.lamp--over)')) {
    const light = lamp.getBoundingClientRect();
    const over = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const { textContent, parentElement: holder } = walk.currentNode;
      if (!textContent.trim() || holder.closest('.seal, .skip, .ink__sheet, script, noscript')) continue;
      if (light.top > 0 && holder.closest('.site-nav')) continue;
      const range = document.createRange();
      range.selectNodeContents(walk.currentNode);
      const style = getComputedStyle(holder);
      const size = parseFloat(style.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      const ink = luminance(...style.color.match(/[\d.]+/g).slice(0, 3).map(Number));
      for (const { left, top, width, height } of range.getClientRects()) {
        if (width < 2 || top >= light.bottom || top + height <= light.top || left < 0 || left + width > innerWidth) continue;
        if (left >= light.right || left + width <= light.left) continue;
        over.push({ words: textContent.trim().slice(0, 30), x: left - light.left, y: top - light.top, w: width, h: height, ink, large });
      }
    }
    if (!over.length) continue;
    for (let t = 0; t < 20; t += 1) {
      lamp.lamp.photograph({ t: 6 + t * 1.05, flare: t % 2, hand: [light.width * ((t * 0.37) % 1), t % 3 ? 0 : 1] });
      Object.assign(sheet, { width: lamp.width, height: lamp.height });
      paint.fillStyle = getComputedStyle(document.documentElement).backgroundColor;
      paint.fillRect(0, 0, sheet.width, sheet.height);
      paint.drawImage(lamp, 0, 0);
      const { data } = paint.getImageData(0, 0, sheet.width, sheet.height);
      const scale = sheet.width / light.width;
      for (const { words, x, y, w, h, ink, large } of over) {
        for (let j = Math.max(0, y); j < Math.min(y + h, light.height - 1); j += 4) {
          for (let i = Math.max(0, x); i < Math.min(x + w, light.width - 1); i += 6) {
            const at = 4 * (Math.floor(j * scale) * sheet.width + Math.floor(i * scale));
            const ground = luminance(data[at], data[at + 1], data[at + 2]);
            const ratio = ((Math.max(ink, ground) + 0.05) / (Math.min(ink, ground) + 0.05)) * (large ? 1.5 : 1);
            worst[words] = Math.min(worst[words] ?? 99, ratio);
          }
        }
      }
    }
  }
  return worst;
});

const LIT = ['/', '/work', '/research', '/writing', '/playground', '/about', '/tools', '/notes/beige-pc', '/work/xraybot', '/work/cuda-blackwell-labs', '/figures', '/studio'];
for (const colorScheme of ['light', 'dark']) {
  for (const route of LIT) {
    test(`all text on ${route} can be read on it, ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(route);
      await lit(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
      await page.evaluate(() => document.fonts.ready);
      // The marked link goes from red to ink as the bar clears.
      await page.evaluate(() => document.getAnimations().forEach((move) => move.effect.getTiming().iterations === 1 && move.finish()));
      const worst = await readings(page);
      expect(Object.keys(worst).length).toBeGreaterThan(2);
      const unread = Object.entries(worst).filter(([, ratio]) => ratio < 4.5).map(([words, ratio]) => `${words}: ${ratio.toFixed(2)}`);
      expect(unread).toEqual([]);
    });
  }
}

test('it goes on from page to page, and Pause holds it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/notes/beige-pc');
  await lit(page);
  const now = () => page.locator('.lamp--top').evaluate((el) => el.lamp.moment());
  const from = await now();
  await expect.poll(async () => (await now()).t).toBeGreaterThan(from.t);
  await page.evaluate(() => (document.querySelector('.lamp--top').kept = true));
  await page.getByRole('contentinfo').getByRole('link').first().waitFor();
  await page.locator('a[href="/studio"], a[href^="/work/"]').first().click();
  await expect(page).not.toHaveURL(/notes/);
  expect(await page.evaluate(() => document.querySelector('.lamp--top').kept), 'it started again').toBe(true);
  await expect.poll(async () => (await now()).flare, 'it never settles').toBeLessThan(0.2);
  await page.getByRole('button', { name: 'Pause the pictures' }).first().click();
  const held = await now();
  await page.waitForTimeout(300);
  expect((await now()).t).toBe(held.t);
});

test('it stands still for a reader who has asked for less motion', async ({ page }) => {
  await page.goto('/about');
  await lit(page);
  const held = await pixels(page);
  await page.waitForTimeout(300);
  expect(await pixels(page)).toBe(held);
});

test('the bar is clear at the top of a page without a picture, and paper over its text', async ({ page }) => {
  const paper = 'rgb(244, 242, 237)';
  const bar = page.locator('.site-nav');
  await page.goto('/research');
  await lit(page);
  await expect(bar).toHaveCSS('background-color', paper);
  await page.goto('/work/xraybot');
  await lit(page);
  await expect(bar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect(bar).toHaveCSS('background-color', paper);
  await expect(page.locator('.lamp--top')).not.toBeInViewport();
});

test('a picture’s light starts at its lower edge and goes right across', async ({ page }) => {
  for (const route of ['/', '/work', '/about']) {
    await page.goto(route);
    await lit(page);
    const picture = await page.locator('.ink__sheet').first().boundingBox();
    const light = await page.locator('.lamp--foot').first().boundingBox();
    expect(Math.abs(picture.y + picture.height - light.y)).toBeLessThanOrEqual(1);
    expect([picture.x, light.x]).toEqual([0, 0]);
    expect(Math.abs(picture.width - light.width)).toBeLessThanOrEqual(1);
    expect(picture.width).toBeGreaterThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth) - 1);
  }
});

/** Brightness and colour of the light at `share` of the way along, `down` pixels from the edge. */
const along = (page, lamp, down) => page.locator(lamp).first().evaluate((el, row) => {
  el.lamp.photograph({ t: 6, flare: 0, hand: [0, 0] });
  const scale = el.height / el.clientHeight;
  const { data } = el.getContext('2d').getImageData(0, Math.round(row * scale), el.width, 1);
  let sum = 0;
  for (let i = 3; i < data.length; i += 4) sum += data[i] / 255;
  return sum / el.width;
}, down);

for (const colorScheme of ['light', 'dark']) {
  test(`the edge is a crisp line with a soft tail, and not a tint, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    for (const [route, lamp] of [['/', '.lamp--foot'], ['/work', '.work__strip .lamp--foot'], ['/work/xraybot', '.lamp--top']]) {
      await page.goto(route);
      await page.locator(lamp).first().scrollIntoViewIfNeeded();
      await expect(page.locator(lamp).first()).toHaveAttribute('data-lit', '');
      const [line, near, far] = [await along(page, lamp, 0), await along(page, lamp, 12), await along(page, lamp, 60)];
      expect(line, `${route}: the line`).toBeGreaterThan(0.75);
      expect(near, `${route}: the tail`).toBeLessThan(line - 0.15);
      expect(far, `${route}: further out`).toBeLessThan(near);
      expect(far, `${route}: it reaches`).toBeGreaterThan(0.05);
    }
  });
}

test('every picture on every page has the light at its edge', async ({ page }) => {
  for (const route of ['/', '/work', '/research', '/writing', '/playground', '/about', '/tools', '/notes/beige-pc', '/work/xraybot', '/work/warpphysics']) {
    await page.goto(route);
    await lit(page);
    const dark = await page.evaluate(() =>
      [...document.querySelectorAll('.ink__frame, .optic__frame, .pick__figure')].filter((el) => !el.querySelector('.lamp[data-lit]')).length);
    expect(dark, route).toBe(0);
    if (!(await page.locator('main .ink__frame, .head .ink__frame').count())) await expect(page.locator('.lamp--top'), route).toHaveCount(1);
  }
});

test('one graphics context draws them all, so the pictures keep theirs', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    window.contexts = 0;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      window.contexts += kind === 'webgl2' && !this.isConnected ? 1 : 0;
      return get.call(this, kind, ...rest);
    };
  });
  await page.goto('/');
  await lit(page);
  expect(await page.locator('.lamp').count()).toBeGreaterThan(6);
  expect(await page.evaluate(() => window.contexts)).toBe(1);
});

test('a phone that refuses video gets a picture that moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('saving power', 'NotAllowedError'));
  });
  await page.goto('/work');
  const moving = page.locator('.opening img.ink__reel');
  await expect(moving).toHaveAttribute('src', '/assets/prints/tower-small.webp');
  await page.getByRole('button', { name: 'Pause the pictures' }).click();
  await expect(moving).toHaveCount(0);
});
