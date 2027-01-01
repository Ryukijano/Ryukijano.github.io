/**
 * How the design arrives. Fast is not the point on its own — the point is that
 * the typography and the plate land intact, and land before the JavaScript.
 */
import { expect, test } from '@playwright/test';

test('nothing is requested from a third-party origin', async ({ page }) => {
  // The fonts used to come from fonts.googleapis.com via fonts.gstatic.com:
  // render-blocking CSS from one origin, then font files from another, two
  // sequential round trips before text could paint in its intended face.
  const external = [];
  page.on('request', (r) => {
    const host = new URL(r.url()).host;
    if (!host.startsWith('127.0.0.1') && !host.startsWith('localhost')) external.push(r.url());
  });
  for (const route of ['/', '/home', '/work', '/research', '/playground', '/tools', '/music', '/work/aims-surgical-phase-detection', '/work/city-of-london-quantum-hackathon', '/notes/beige-pc']) {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
  }
  expect(external).toEqual([]);
});

test('all five faces load, and none of the dropped ones are requested', async ({ page }) => {
  const fonts = [];
  page.on('response', (r) => {
    if (r.url().endsWith('.woff2')) fonts.push(r.url().split('/').pop());
  });
  await page.goto('/research'); // the only page that uses the serif italic
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() =>
    Promise.all([
      document.fonts.load('400 1rem "Source Serif 4"'),
      document.fonts.load('italic 400 1rem "Source Serif 4"'),
      document.fonts.load('400 1rem "IBM Plex Sans"'),
      document.fonts.load('400 1rem "IBM Plex Mono"'),
    ]),
  );
  expect(fonts.sort()).toEqual([
    'ibm-plex-mono-400.woff2',
    'ibm-plex-sans-400.woff2',
    'source-serif-4-italic.woff2',
    'source-serif-4-upright-var.woff2',
  ]);
});

test('the display serif is preloaded, and only it', async ({ page }) => {
  // Preloading all five would put 122 kB of font in front of the opening
  // print, which is the LCP element on the home page.
  await page.goto('/home');
  const preloaded = await page.$$eval('link[rel="preload"][as="font"]', (ls) =>
    ls.map((l) => l.getAttribute('href')),
  );
  expect(preloaded).toEqual(['/fonts/source-serif-4-upright-var.woff2']);
});

for (const [colorScheme, wanted, other] of [['light', 'cove', 'pine'], ['dark', 'pine', 'cove']]) {
  test(`the ${colorScheme} stock fetches its own opening print, once, and not the other`, async ({ page }) => {
    const fetched = [];
    page.on('request', (r) => {
      const print = r.url().match(/prints\/(\w+)\.webp/);
      if (print) fetched.push(print[1]);
    });
    await page.emulateMedia({ colorScheme });
    await page.goto('/home');
    await expect
      .poll(() => page.locator(`.hero .ink__still--${colorScheme}`).evaluate((el) => el.complete && el.naturalWidth))
      .toBeGreaterThan(0);
    expect(fetched.filter((id) => id === wanted)).toHaveLength(1);
    expect(fetched).not.toContain(other);
  });
}

for (const route of ['/home', '/work/aims-surgical-phase-detection']) {
  test(`${route} does not shift while the fonts swap`, async ({ page }) => {
    // Case-study pages are entirely text, so a fallback with the wrong metrics
    // moves every line. The 'Source Serif Fallback' face overrides size-adjust,
    // ascent and descent to match Source Serif 4.
    await page.goto(route);
    const cls = await page.evaluate(
      () =>
        new Promise((resolve) => {
          let total = 0;
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) if (!e.hadRecentInput) total += e.value;
          }).observe({ type: 'layout-shift', buffered: true });
          setTimeout(() => resolve(total), 1200);
        }),
    );
    expect(cls, `cumulative layout shift was ${cls}`).toBeLessThan(0.02);
  });
}

/** The recorded figures that move, and how many each case study has. */
const LOOPS = [
  ['/work/agentic-structure-from-motion', 1],
  ['/work/aims-surgical-phase-detection', 1],
  ['/work/pothole-detection-arxiv', 1],
  ['/work/deep-rl-and-hugging-face', 2],
  ['/work/warpphysics', 1],
];

test('recorded loops load with a still poster', async ({ page }) => {
  for (const [route, count] of LOOPS) {
    await page.goto(route);
    const loops = page.locator('.plate__sheet--loop img');
    await expect(loops, route).toHaveCount(count);
    for (const loop of await loops.all()) {
      await expect(loop).toHaveAttribute('src', /\/assets\/media\/.+(?<!-poster)\.(gif|webp)$/);
      // Playwright runs with reduced-motion, so the same <img> shows the
      // poster and keeps its alt text rather than being hidden with it.
      await loop.scrollIntoViewIfNeeded();
      await expect(loop).toBeVisible();
      await expect(loop).toHaveAttribute('alt', /\S/);
      await expect.poll(() => loop.evaluate((img) => img.complete && img.currentSrc)).toMatch(/-poster\.(webp|avif)$/);
      // The loop itself is still deployed, and served as what it is.
      const src = await loop.getAttribute('src');
      const response = await page.request.get(src);
      expect(response.ok(), `${route} ${src}`).toBe(true);
      expect(response.headers()['content-type'], `${route} ${src}`).toBe(`image/${src.split('.').pop()}`);
    }
  }
});

test('under reduced motion a loop has a Play button that starts it, and no other, and stops it again', async ({ page }) => {
  // One route for the expensive painted-frames check; the swap itself is
  // the same mechanism on every loop.
  await page.goto('/work/deep-rl-and-hugging-face');
  const figure = page.locator('.plate', { has: page.locator('.plate__sheet--loop') });
  const sheet = figure.first().locator('.plate__sheet');
  const gif = sheet.locator('img');
  const play = figure.first().getByRole('button');
  await gif.scrollIntoViewIfNeeded();
  await expect(play).toHaveText('Play');
  // Beside the picture and not on it: some of them have lettering in every corner.
  const [under, picture] = [await play.locator('..').boundingBox(), await sheet.boundingBox()];
  expect(under.y).toBeGreaterThanOrEqual(picture.y + picture.height);
  await play.click();
  await expect(play).toHaveText('Pause');
  await expect(play).toBeFocused();
  await expect.poll(() => gif.evaluate((img) => img.complete && img.currentSrc)).toMatch(/\.gif$/);
  const box = await sheet.boundingBox();
  const clip = { x: box.x, y: box.y, width: Math.min(box.width, 600), height: Math.min(box.height, 400) };
  const a = await page.screenshot({ clip });
  await page.waitForTimeout(1200);
  const b = await page.screenshot({ clip });
  expect(a.equals(b), 'loop should paint changing frames after play').toBe(false);

  const other = figure.nth(1);
  await other.scrollIntoViewIfNeeded();
  await expect(other.getByRole('button')).toHaveText('Play');
  await expect.poll(() => other.locator('img').evaluate((img) => img.complete && img.currentSrc)).toMatch(/-poster\.webp$/);

  await play.click();
  await expect(play).toHaveText('Play');
  await expect.poll(() => gif.evaluate((img) => img.complete && img.currentSrc)).toMatch(/-poster\.(webp|avif)$/);
  // The switch in the footer speaks for all of them.
  await page.getByRole('button', { name: 'Play the pictures' }).click();
  await expect(figure.getByRole('button', { name: /^Pause/ })).toHaveCount(2);
});

test('under normal motion a loop needs no Play button', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.goto('/work/deep-rl-and-hugging-face');
  const gif = page.locator('.plate__sheet--loop img').first();
  await gif.scrollIntoViewIfNeeded();
  await expect(page.locator('.plate__play').first()).toBeHidden();
  await expect.poll(() => gif.evaluate((img) => img.complete && img.currentSrc)).toMatch(/\.gif$/);
  await ctx.close();
});

test('Pause in the footer puts every recorded loop back on its still', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.goto('/work/deep-rl-and-hugging-face');
  const loops = page.locator('.plate__sheet--loop img');
  await expect(loops).toHaveCount(2);
  for (const loop of await loops.all()) await expect(loop).toHaveAttribute('src', /\.gif$/);
  await page.getByRole('button', { name: 'Pause the pictures' }).click();
  // A GIF cannot be stopped where it is, so its poster stands in for it.
  for (const loop of await loops.all()) await expect(loop).toHaveAttribute('src', /-poster\.(webp|avif)$/);
  await page.getByRole('button', { name: 'Play the pictures' }).click();
  for (const loop of await loops.all()) await expect(loop).toHaveAttribute('src', /\.gif$/);
  await ctx.close();
});

test('the pothole case study shows the paper figures', async ({ page }) => {
  await page.goto('/work/pothole-detection-arxiv');
  const images = page.locator('.plate__sheet img');
  await expect(images).toHaveCount(4);
  await expect(images.nth(0)).toHaveAttribute('src', /pothole-samples\.webp$/);
  await expect(images.nth(1)).toHaveAttribute('src', /pothole-pipeline\.webp$/);
  await expect(images.nth(2)).toHaveAttribute('src', /pothole-detect\.webp$/);
  // The same Figure 4 frames, alternated in place.
  await expect(images.nth(3)).toHaveAttribute('src', /pothole-blink\.gif$/);
});

test('reduced motion draws nothing until the reader asks', async ({ page }) => {
  const loops = [];
  page.on('request', (request) => /\.(webm|mp4)$/.test(request.url()) && loops.push(request.url()));
  await page.goto('/home');
  const print = page.locator('.hero__print');
  await expect(print.getByRole('button', { name: 'Play' })).toBeVisible();
  await page.waitForTimeout(500);
  // Neither a print nor a drawing.
  await expect(page.locator('canvas:not(.lamp)')).toHaveCount(0);
  expect(loops, 'an animation was fetched for a reader who wants stillness').toEqual([]);
  await print.getByRole('button', { name: 'Wireframe' }).click();
  await expect(print.locator('canvas.is-drawn')).toBeVisible();
  // A view was asked for, not motion: the picture changes and then holds.
  // The light lies on the picture's foot, and comes up over a second or two.
  await expect(print.locator('.lamp--over')).toHaveCSS('opacity', '1');
  const sheet = print.locator('.ink__sheet');
  const a = await sheet.screenshot();
  await page.waitForTimeout(600);
  expect((await sheet.screenshot()).equals(a), 'the print moved without being asked').toBe(true);
});

test('a print plays the animation supplied for it, and the recordings beside the drawings move too', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const loop = page.waitForResponse(/\/prints\/cove\.webm$/);
  await page.goto('/home');
  expect((await loop).ok()).toBe(true);

  const recorded = page.locator('.picks img[src*="warpphysics-rollout"]');
  await expect(recorded).toHaveAttribute('src', /warpphysics-rollout\.webp$/);
  // Two drawings side by side, and neither waits for the other.
  const pair = page.locator('.picks .drawing');
  await pair.nth(1).scrollIntoViewIfNeeded();
  await expect(pair.nth(1).locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: 'Pause the pictures' }).click();
  await expect(recorded).toHaveAttribute('src', /warpphysics-rollout-poster\.webp$/);
  await ctx.close();
});

test('a print moves, and Pause stops every print', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.goto('/home');
  const print = page.locator('.hero__print');
  await expect(print.locator('canvas.is-drawn')).toBeVisible();
  // The light lies on the picture's foot, and comes up over a second or two.
  await expect(print.locator('.lamp--over')).toHaveCSS('opacity', '1');
  const sheet = print.locator('.ink__sheet');
  const a = await sheet.screenshot();
  await page.waitForTimeout(700);
  expect((await sheet.screenshot()).equals(a), 'the print should be moving').toBe(false);
  await print.getByRole('button', { name: 'Pause' }).click();
  await page.waitForTimeout(150);
  const b = await sheet.screenshot();
  await page.waitForTimeout(500);
  expect((await sheet.screenshot()).equals(b), 'the print should hold').toBe(true);
  await expect(page.locator('.ledge__cat img')).toHaveCount(1);
  await ctx.close();
});

test('the still stays when the shader cannot run, and the animation plays over it', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/home');
  await page.waitForTimeout(800);
  await expect(page.locator('canvas.ink__canvas')).toHaveCount(0);
  await expect(page.locator('.hero .ink__still--light')).toBeVisible();
  const film = page.locator('.hero video.ink__reel');
  await expect.poll(() => film.evaluate((el) => !el.paused && el.currentTime > 0)).toBe(true);
  // Nor can a drawing, and it keeps its still as well.
  const drawing = page.locator('.picks .drawing').first();
  await drawing.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await expect(page.locator('canvas:not(.lamp)')).toHaveCount(0);
  await expect(drawing.locator('.ink__still--light')).toBeVisible();
  await ctx.close();
});

test('a lost drawing context leaves the still, and the print comes back', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.goto('/home');
  const canvas = page.locator('.hero canvas.is-drawn');
  await expect(canvas).toBeVisible();
  await canvas.evaluate((el) => {
    el.dataset.first = 'yes';
    el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
  });
  await expect(page.locator('.hero canvas[data-first]')).toHaveCount(0);
  await expect(page.locator('.hero .ink__still--light')).toBeVisible();
  await expect(canvas).toBeVisible();
  await ctx.close();
});
