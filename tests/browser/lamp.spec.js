/** The light on the paper: text reads on it, it moves, it stops when asked, it is left behind. */
import { expect, test } from '@playwright/test';

const lit = (page) => expect(page.locator('.lamp').first()).toHaveAttribute('data-lit', '');
const pixels = (page) => page.locator('.lamp').first().evaluate((el) => {
  el.lamp.photograph({});
  return el.toDataURL();
});

/**
 * The least contrast each line of text over any light on the page ever has. The colours
 * lean and reach in cycles of sixteen to thirty seconds: moments all through more than a
 * minute of that are drawn on the paper, and every line is read against the worst pixel
 * behind it. Large type is allowed 3:1, so its figure is scaled to be held to 4.5 with the rest.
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
      if (!textContent.trim() || holder.closest('.seal, .skip, .ink__sheet, .feed__scroll, script, noscript')) continue;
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
      lamp.lamp.photograph({ t: 6 + t * 3.9 });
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

const LIT = ['/home', '/work', '/research', '/writing', '/playground', '/about', '/tools', '/notes/beige-pc', '/work/xraybot', '/work/cuda-blackwell-labs', '/work/branchrt', '/work/dalton-mills-vr-reconstruction', '/work/aims-surgical-phase-detection', '/doomscroll'];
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

test('the name can be read on the feed’s light at every shape of small window', async ({ page }) => {
  for (const [width, height] of [[390, 664], [412, 732], [500, 700], [640, 800], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/doomscroll?at=xraybot');
    await lit(page);
    await page.evaluate(() => document.fonts.ready);
    const worst = await readings(page);
    for (const [words, ratio] of Object.entries(worst)) expect(ratio, `${words} at ${width}x${height}`).toBeGreaterThanOrEqual(4.5);
    // Unplaced, the bar would lie under the light and not on it.
    await expect(page.locator('.site-nav')).not.toHaveCSS('position', 'static');
  }
});

test('it goes on from page to page, and Pause holds it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // Two projects one after the other that open on plain paper.
  await page.goto('/work/aims-surgical-phase-detection');
  await lit(page);
  const now = () => page.locator('.lamp--top').evaluate((el) => el.lamp.moment());
  const from = await now();
  await expect.poll(async () => (await now()).t).toBeGreaterThan(from.t);
  await page.evaluate(() => (document.querySelector('.lamp--top').kept = true));
  await page.locator('.next a').click();
  await expect(page).toHaveURL(/got-jepa/);
  expect(await page.evaluate(() => document.querySelector('.lamp--top').kept), 'it started again').toBe(true);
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
  await page.goto('/work/dalton-mills-vr-reconstruction');
  await lit(page);
  await expect(bar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect(bar).toHaveCSS('background-color', paper);
  await expect(page.locator('.lamp--top')).not.toBeInViewport();
});

test('a picture’s light starts at its lower edge and goes right across', async ({ page }) => {
  for (const route of ['/home', '/work', '/about', '/work/xraybot']) {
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

const EDGES = [['/home', '.lamp--foot'], ['/work', '.across .lamp--foot'], ['/work/dalton-mills-vr-reconstruction', '.lamp--top']];
const reach = async (page, [route, lamp]) => {
  await page.goto(route);
  await page.locator(lamp).first().scrollIntoViewIfNeeded();
  await expect(page.locator(lamp).first()).toHaveAttribute('data-lit', '');
  return page.locator(lamp).first();
};

for (const colorScheme of ['light', 'dark']) {
  test(`it is graded into the paper a long way, from a hair of warmth, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    for (const edge of EDGES) {
      const lamp = await reach(page, edge);
      const [line, ...grade] = await lamp.evaluate((el) => {
        el.lamp.photograph({ t: 6 });
        const scale = el.height / el.clientHeight;
        const paper = getComputedStyle(document.documentElement).backgroundColor.match(/\d+/g).map(Number);
        const sheet = Object.assign(document.createElement('canvas'), { width: el.width, height: el.height });
        const paint = sheet.getContext('2d');
        paint.fillStyle = `rgb(${paper})`;
        paint.fillRect(0, 0, el.width, el.height);
        paint.drawImage(el, 0, 0);
        // How far each row is from plain paper, in levels of its most changed channel, on average.
        return [0, 4, 30, 60, 120, 200].map((row) => {
          const { data } = paint.getImageData(0, Math.round(row * scale), el.width, 1);
          let sum = 0;
          for (let i = 0; i < data.length; i += 4) sum += Math.max(...paper.map((v, k) => Math.abs(v - data[i + k])));
          return sum / el.width;
        });
      });
      expect(line, `${edge[0]}: the hair`).toBeGreaterThan(grade[0]);
      // It may hold for the first rows, where its lightness is kept to what words need. It never swells into a band.
      grade.slice(1).forEach((v, i) => expect(v, `${edge[0]}: it thins`).toBeLessThan(grade[i] + 8));
      expect(grade[0], `${edge[0]}: it stands clear of the paper`).toBeGreaterThan(40);
      expect(grade[2], `${edge[0]}: and is no thin outline`).toBeGreaterThan(grade[0] / 2);
      expect(grade[3], `${edge[0]}: it reaches`).toBeGreaterThan(16);
    }
  });
}

/** What the light looks like on the page's own paper at each of `moments`, one row of it or all, as levels from 0 to 255. */
const onPaper = (lamp, moments, row) => lamp.evaluate((el, [times, only]) => {
  const sheet = document.createElement('canvas');
  const paint = sheet.getContext('2d', { willReadFrequently: true });
  return times.map((t) => {
    el.lamp.photograph({ t });
    Object.assign(sheet, { width: 48, height: only === null ? 24 : 1 });
    paint.fillStyle = getComputedStyle(document.documentElement).backgroundColor;
    paint.fillRect(0, 0, 48, 24);
    if (only === null) paint.drawImage(el, 0, 0, 48, 24);
    else paint.drawImage(el, 0, only, el.width, 1, 0, 0, 48, 1);
    return [...paint.getImageData(0, 0, sheet.width, sheet.height).data];
  });
}, [moments, row ?? null]);
const furthest = (one, other) => one.reduce((most, v, i) => Math.max(most, Math.abs(v - other[i])), 0);

for (const colorScheme of ['light', 'dark']) {
  test(`the colour on the paper is seen to move, and never jumps, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    for (const edge of EDGES) {
      const [now, blink, look] = await onPaper(await reach(page, edge), [6, 6.1, 14]);
      expect(furthest(now, blink), `${edge[0]}: a tenth of a second`).toBeLessThanOrEqual(3);
      expect(furthest(now, look), `${edge[0]}: eight seconds`).toBeGreaterThan(20);
    }
  });

  test(`the edge it falls from only breathes, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    for (const edge of EDGES) {
      const [now, ...rest] = await onPaper(await reach(page, edge), [6, 7, 9, 13, 21, 36], 0);
      expect(furthest(now, rest[0]), `${edge[0]}: a second`).toBeLessThanOrEqual(8);
      for (const then of rest) expect(furthest(now, then), `${edge[0]}: at any time`).toBeLessThanOrEqual(40);
      // Lamplight all along, and never white.
      for (let i = 0; i < now.length; i += 4) {
        expect(now[i], `${edge[0]}: warm at ${i / 4}`).toBeGreaterThan(now[i + 2]);
        expect(now[i + 2], `${edge[0]}: not white at ${i / 4}`).toBeLessThan(225);
      }
    }
  });

  test(`several colours lie on the paper, on pages with a picture and without, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    for (const edge of EDGES) {
      const [now] = await onPaper(await reach(page, edge), [6]);
      const hues = new Set();
      for (let i = 0; i < 48 * 8 * 4; i += 4) {
        const [r, g, b] = now.slice(i, i + 3);
        const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
        if (most - least < 24) continue;
        const turn = most === r ? (g - b) / (most - least) : most === g ? 2 + (b - r) / (most - least) : 4 + (r - g) / (most - least);
        hues.add(Math.floor(((turn + 6) % 6) * 2));
      }
      expect(hues.size, edge[0]).toBeGreaterThanOrEqual(3);
    }
  });
}

test('one light at a time: a picture across the page, a page without one, and the first of the selected work', async ({ page }) => {
  for (const route of ['/home', '/work', '/research', '/writing', '/playground', '/about', '/tools', '/notes/beige-pc', '/work/xraybot', '/work/warpphysics', '/work/dalton-mills-vr-reconstruction', '/404.html']) {
    await page.goto(route);
    await lit(page);
    const { unlit, framed, top, opening } = await page.evaluate(() => {
      const wide = [...document.querySelectorAll('.ink__frame, .optic__frame')].filter((el) => el.clientWidth >= document.documentElement.clientWidth - 1);
      return {
        unlit: wide.filter((el) => !el.querySelector('.lamp[data-lit]')).length,
        framed: [...document.querySelectorAll('.lamp--round')].map((el) => el.closest('li')?.querySelector('a').getAttribute('href')),
        top: document.querySelectorAll('.lamp--top').length,
        opening: document.querySelectorAll('.opening, .hero').length,
      };
    });
    expect(unlit, route).toBe(0);
    expect(framed, route).toEqual(route === '/home' ? ['/work/xraybot'] : []);
    expect(top, route).toBe(opening ? 0 : 1);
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
  await page.goto('/home');
  await lit(page);
  expect(await page.locator('.lamp').count()).toBeGreaterThan(3);
  expect(await page.evaluate(() => window.contexts)).toBe(1);
});

test('a browser that says yes and then plays nothing gets one too', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => new Promise(() => {});
    Object.defineProperty(HTMLMediaElement.prototype, 'paused', { get: () => false });
  });
  await page.goto('/work/xraybot');
  await expect(page.locator('.opening img.ink__reel')).toHaveAttribute('src', '/assets/prints/frames-small.webp', { timeout: 15_000 });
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
