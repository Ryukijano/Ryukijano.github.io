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
  for (const route of ['/', '/work', '/research', '/playground', '/figures', '/work/aims-surgical-phase-detection', '/notes/beige-pc']) {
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
  await page.goto('/');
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
    await page.goto('/');
    await expect
      .poll(() => page.locator(`.ink__still--${colorScheme}`).evaluate((el) => el.complete && el.naturalWidth))
      .toBeGreaterThan(0);
    expect(fetched.filter((id) => id === wanted)).toHaveLength(1);
    expect(fetched).not.toContain(other);
  });
}

for (const route of ['/', '/work/aims-surgical-phase-detection']) {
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

test('project demos load as loops with a still poster', async ({ page }) => {
  const routes = [
    '/work/dalton-mills-vr-reconstruction',
    '/work/aims-surgical-phase-detection',
    '/work/gemma-le-vla-policy',
    '/work/msc-thesis-surgical-video-prediction',
    '/work/deep-rl-and-hugging-face',
    '/work/h-cgqe-conditional-gqe',
    '/work/yquantum-2025-yale',
    '/work/nqcc-uk-quantum-hackathon',
    '/work/quantum-error-correction',
    '/work/physics-informed-neural-networks',
    '/work/iquhack-2026-nvidia-labs',
    '/work/cuda-blackwell-labs',
    '/work/quantumforge',
    '/work/b3tt3r-3d-reconstruction',
    '/work/quantum-buddies',
  ];

  for (const route of routes) {
    await page.goto(route);
    // Deep RL carries two demos; every other route here carries one.
    const gifs = page.locator('.plate__sheet--loop img');
    const count = await gifs.count();
    expect(count, route).toBeGreaterThan(0);
    for (let i = 0; i < count; i += 1) {
      const gif = gifs.nth(i);
      await expect(gif).toHaveAttribute('src', /\/assets\/media\/.+(?<!-poster)\.(gif|webp)$/);
      // Playwright runs with reduced-motion, so the same <img> shows the
      // poster and keeps its alt text rather than being hidden with it.
      await gif.scrollIntoViewIfNeeded();
      await expect(gif).toBeVisible();
      await expect(gif).toHaveAttribute('alt', /\S/);
      await expect.poll(() => gif.evaluate((img) => img.complete && img.currentSrc)).toMatch(/-poster\.(webp|avif)$/);
      // The loop itself is still deployed, and served as what it is.
      const src = await gif.getAttribute('src');
      const response = await page.request.get(src);
      expect(response.ok(), `${route} ${src}`).toBe(true);
      expect(response.headers()['content-type'], `${route} ${src}`).toBe(`image/${src.split('.').pop()}`);
    }
  }
});

test('reduced motion stills carry a play chip that starts the loop', async ({ page }) => {
  // One route for the expensive painted-frames check; the swap itself is
  // the same mechanism on every loop.
  await page.goto('/work/cuda-blackwell-labs');
  const sheet = page.locator('.plate__sheet--loop').first();
  const gif = sheet.locator('img');
  const play = sheet.locator('.plate__play');
  await gif.scrollIntoViewIfNeeded();
  await expect(play).toBeVisible();
  await play.click();
  await expect(play).toBeHidden();
  await expect.poll(() => gif.evaluate((img) => img.complete && img.currentSrc)).toMatch(/\.gif$/);
  const box = await sheet.boundingBox();
  const clip = { x: box.x, y: box.y, width: Math.min(box.width, 600), height: Math.min(box.height, 400) };
  const a = await page.screenshot({ clip });
  await page.waitForTimeout(1200);
  const b = await page.screenshot({ clip });
  expect(a.equals(b), 'loop should paint changing frames after play').toBe(false);
});

test('the 404 loop carries the same play chip', async ({ page }) => {
  await page.goto('/no-such-route');
  const sheet = page.locator('.plate__sheet--loop');
  const gif = sheet.locator('img');
  const play = sheet.locator('.plate__play');
  await gif.scrollIntoViewIfNeeded();
  await expect(play).toBeVisible();
  await play.click();
  await expect(play).toBeHidden();
  await expect.poll(() => gif.evaluate((img) => img.complete && img.currentSrc)).toMatch(/glitch-wave\.gif$/);
});

test('the play chip stays hidden under normal motion', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.goto('/work/cuda-blackwell-labs');
  const gif = page.locator('.plate__sheet--loop img').first();
  await gif.scrollIntoViewIfNeeded();
  await expect(page.locator('.plate__play').first()).toBeHidden();
  await expect.poll(() => gif.evaluate((img) => img.complete && img.currentSrc)).toMatch(/\.gif$/);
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
  await page.goto('/');
  const print = page.locator('.hero__print');
  await expect(print.getByRole('button', { name: 'Play' })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.locator('canvas.ink__canvas')).toHaveCount(0);
  await print.getByRole('button', { name: 'Wireframe' }).click();
  await expect(print.locator('canvas.is-drawn')).toBeVisible();
  // A view was asked for, not motion: the picture changes and then holds.
  const sheet = print.locator('.ink__sheet');
  const a = await sheet.screenshot();
  await page.waitForTimeout(600);
  expect((await sheet.screenshot()).equals(a), 'the print moved without being asked').toBe(true);
});

test('a print moves, and Pause stops every print', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.goto('/');
  const print = page.locator('.hero__print');
  await expect(print.locator('canvas.is-drawn')).toBeVisible();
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

test('the still stays when the shader cannot run', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await page.waitForTimeout(800);
  await expect(page.locator('canvas.ink__canvas')).toHaveCount(0);
  await expect(page.locator('.ink__still--light')).toBeVisible();
  await ctx.close();
});

test('a lost drawing context leaves the still, and the print comes back', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.goto('/');
  const canvas = page.locator('.hero canvas.is-drawn');
  await expect(canvas).toBeVisible();
  await canvas.evaluate((el) => {
    el.dataset.first = 'yes';
    el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
  });
  await expect(page.locator('.hero canvas[data-first]')).toHaveCount(0);
  await expect(page.locator('.ink__still--light')).toBeVisible();
  await expect(canvas).toBeVisible();
  await ctx.close();
});
