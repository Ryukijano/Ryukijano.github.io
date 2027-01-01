/**
 * The front page: a name, a sentence, and seven things on a table that are the ways into the site, with two robot
 * arms to fetch them. The words and the links are the page; the arms are what makes you stay, and must never stand
 * in the way of them.
 */
import { expect, test } from '@playwright/test';

const LINKS = [
  ['The main page', '/home'],
  ['Work', '/work'],
  ['Research', '/research'],
  ['Writing', '/writing'],
  ['Playground', '/playground'],
  ['About', '/about'],
  ['Doomscroll', '/doomscroll'],
];
const link = (page, name) => page.getByRole('link', { name, exact: true });
const root = (page) => page.locator('html');
/** Waits until the arms have been drawn and nothing moves. */
const still = (page) => expect(root(page)).toHaveClass(/\bdrawn\b.*\bstill\b|\bstill\b.*\bdrawn\b/, { timeout: 40_000 });

/** How much of the picture behind the words isn't blank paper, 0 to 1. */
const drawn = async (page) => {
  const shot = await page.screenshot({ style: 'main { visibility: hidden !important }' });
  return page.evaluate(async (from) => {
    const image = Object.assign(new Image(), { src: from });
    await image.decode();
    const c = Object.assign(document.createElement('canvas'), { width: 96, height: 96 }).getContext('2d');
    c.drawImage(image, 0, 0, 96, 96);
    const { data } = c.getImageData(0, 0, 96, 96);
    let marks = 0;
    for (let k = 4; k < data.length; k += 4) marks += Math.abs(data[k] - data[0]) + Math.abs(data[k + 1] - data[1]) > 24;
    return marks / 9216;
  }, `data:image/png;base64,${shot.toString('base64')}`);
};

test('has a real link to every part of the site, the main page first', async ({ page }) => {
  await page.goto('/');
  const list = page.getByRole('navigation').getByRole('link');
  expect(await list.evaluateAll((all) => all.map((a) => [a.textContent.trim(), a.getAttribute('href')]))).toEqual(LINKS);
  await expect(root(page)).toHaveClass(/\bset\b/);
  const small = [];
  for (const a of await list.all()) { const { width, height } = await a.boundingBox(); if (height < 44 || width < 44) small.push(await a.textContent()); }
  expect(small, 'too small for a thumb').toEqual([]);
});

test('reads as a page before any script has run', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gyanateet Dutta');
  await expect(page.getByText('I build machine learning systems, GPU code and quantum circuits')).toBeVisible();
  for (const [name] of LINKS) await expect(link(page, name)).toBeInViewport();
  await link(page, 'The main page').click();
  await expect(page).toHaveURL('/home');
  await context.close();
});

test('the name leads from any page to the main one, and from there to the front', async ({ page }) => {
  await page.goto('/about');
  await page.locator('.site-nav__wordmark').click();
  await expect(page).toHaveURL('/home');
  await expect(page.locator('.hero__name')).toBeVisible();
  await page.locator('.site-nav__wordmark').click();
  await expect(page).toHaveURL('/');
  await expect(link(page, 'The main page')).toBeVisible();
});

for (const [hash, to] of [['#academic', '/research'], ['#builder', '/home']]) {
  test(`an old link to ${hash} still opens what it was for`, async ({ page }) => {
    await page.goto(`/${hash}`);
    await expect(page).toHaveURL(to);
  });
}

test('the words, the things and the names keep out of one another’s way', async ({ page }) => {
  await page.goto('/');
  await still(page);
  const boxes = await page.evaluate(() => {
    const of = (el) => { const r = document.createRange(); r.selectNodeContents(el); const { left, right, top, bottom } = r.getBoundingClientRect(); return [el.textContent.trim().slice(0, 20), left, right, top, bottom]; };
    return [...document.querySelectorAll('h1, header p, nav a span, .hint')].filter((el) => getComputedStyle(el).visibility !== 'hidden').map(of);
  });
  const { width, height } = page.viewportSize();
  for (const [name, left, right, top, bottom] of boxes) {
    expect(left, name).toBeGreaterThanOrEqual(0);
    expect(right, name).toBeLessThanOrEqual(width);
    expect(top, name).toBeGreaterThanOrEqual(0);
    expect(bottom, name).toBeLessThanOrEqual(height);
  }
  for (const [j, a] of boxes.entries()) for (const b of boxes.slice(j + 1)) {
    const over = Math.min(a[2], b[2]) - Math.max(a[1], b[1]) > 0 && Math.min(a[4], b[4]) - Math.max(a[3], b[3]) > 4;
    expect(over, `${a[0]} over ${b[0]}`).toBe(false);
  }
});

test('the eye coming nearer makes the words larger, and not the page', async ({ browser, baseURL }) => {
  // A tablet zooms out to show all of a page that grows, and the next page then has no place to open out of.
  const viewport = { width: 1024, height: 768 };
  const context = await browser.newContext({ baseURL, viewport, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto('/');
  await expect(root(page)).toHaveClass(/\bdrawn\b/);
  await page.locator('main').evaluate((main) => { main.style.transform = 'scale(1.2)'; });
  expect(await page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(() => done({ width: innerWidth, height: innerHeight }))); }))).toEqual(viewport);
  await context.close();
});

test('without WebGL there is every link, and nothing breaks', async ({ page }) => {
  const faults = [];
  page.on('pageerror', ({ message }) => faults.push(message));
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function none(kind, ...more) { return kind === 'webgl2' ? null : get.call(this, kind, ...more); };
  });
  await page.goto('/');
  await page.setViewportSize({ width: 740, height: 360 });
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
  for (const [name] of LINKS) await expect(link(page, name).locator('span')).toBeInViewport({ ratio: 1 });
  expect((await page.getByRole('heading', { level: 1 }).boundingBox()).width).toBeGreaterThan(200);
  await link(page, 'Work').click();
  await expect(page).toHaveURL('/work');
  expect(faults).toEqual([]);
});

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference' });
  // The picture is drawn by the processor here, so a wide page is a small one.
  test.slow();
  test.beforeEach(async ({ page }) => {
    if (page.viewportSize().width > 1000) await page.setViewportSize({ width: 960, height: 600 });
  });

  test('the arms are drawn, come to rest, and then nothing is drawn until somebody moves', async ({ page }) => {
    const faults = [];
    page.on('pageerror', ({ message }) => faults.push(message));
    page.on('console', (line) => line.type() === 'error' && faults.push(line.text()));
    await page.addInitScript(() => {
      window.draws = 0;
      for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const draw = WebGL2RenderingContext.prototype[name];
        WebGL2RenderingContext.prototype[name] = function counted(...all) { window.draws += 1; return draw.apply(this, all); };
      }
    });
    await page.goto('/');
    await still(page);
    const before = await page.evaluate(() => window.draws);
    expect(before).toBeGreaterThan(0);
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.draws), 'it draws while nothing moves').toBe(before);
    expect(await drawn(page)).toBeGreaterThan(0.08);
    expect(faults).toEqual([]);
  });

  test('on a short wide page they come to rest too', async ({ page, isMobile }) => {
    test.skip(isMobile, 'no keyboard');
    await page.setViewportSize({ width: 667, height: 331 });
    await page.goto('/');
    for (let k = 0; k < 3; k += 1) await page.keyboard.press('Tab');
    await expect(link(page, 'Research')).toHaveClass(/\bon\b/);
    await still(page);
  });

  for (const says of [true, false]) test(`the next page opens out of the thing that was chosen, and closes into it again${says ? '' : ', in a browser that doesn’t say where one comes from'}`, async ({ page }) => {
    if (!says) await page.addInitScript(() => Object.defineProperty(window, 'navigation', { value: undefined }));
    await page.addInitScript(() => {
      addEventListener('pagereveal', ({ viewTransition }) => {
        window.came = 'plain';
        viewTransition?.ready.then(() => { window.came = document.documentElement.dataset.through; }, () => { window.came = 'skipped'; });
      });
    });
    await page.goto('/');
    await link(page, 'Writing').click();
    await expect(page).toHaveURL('/writing');
    await expect.poll(() => page.evaluate(() => window.came)).toBe('in');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // It is over when the page is its own again.
    await expect(root(page)).not.toHaveAttribute('data-through', /./);
    await page.goBack();
    await expect(page).toHaveURL('/');
    // The arm puts it back, and its name is the one that is underlined.
    await expect(link(page, 'Writing')).toHaveClass(/\bon\b/);
    await still(page);
  });

  test('whoever is there before the letters have come loses nothing', async ({ page, isMobile }) => {
    test.skip(isMobile, 'no keyboard');
    const faults = [];
    page.on('pageerror', ({ message }) => faults.push(message));
    // The arms wait for the letters, for 0.9 s at most. Here the letters come after the keys, however slow the machine.
    await page.addInitScript(() => { const wait = window.setTimeout; window.setTimeout = (go, time, ...more) => wait(go, time === 900 ? 30_000 : time, ...more); });
    let pressed;
    const keys = new Promise((done) => { pressed = done; });
    await page.route('**/*.woff2', async (route) => { await keys; await route.continue(); });
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForFunction(() => document.querySelector('nav a')?.draggable === false);
    for (let k = 0; k < 3; k += 1) await page.keyboard.press('Tab');
    await expect(link(page, 'Research')).toHaveClass(/\bon\b/);
    await expect(root(page)).not.toHaveClass(/\bdrawn\b/);
    pressed();
    await still(page);
    expect(faults).toEqual([]);
  });

  test('a second click doesn’t wait for the arms', async ({ page }) => {
    await page.addInitScript(() => {
      const note = (name) => () => sessionStorage.setItem(name, performance.now());
      addEventListener('click', note('clicked'), true);
      window.navigation.addEventListener('navigate', note('left'));
    });
    await page.goto('/');
    await still(page);
    await link(page, 'About').dblclick();
    await expect(page).toHaveURL('/about');
    expect(await page.evaluate(() => sessionStorage.left - sessionStorage.clicked), 'milliseconds').toBeLessThan(300);
  });

  test('a thing that stands before another’s name opens its own page', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the same code, by mouse');
    await page.goto('/');
    await still(page);
    const [book, next] = [await link(page, 'Writing').boundingBox(), await link(page, 'Playground').boundingBox()];
    const [x, y] = [book.x + book.width / 2, book.y + book.height * 0.5];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 0.22 * book.width, y, { steps: 8 });
    await page.waitForTimeout(300);
    await page.mouse.up();
    await page.mouse.click(next.x + 0.04 * next.width, y);
    await expect(page).toHaveURL('/writing');
  });

  test('a thing can be taken and thrown, and the arms put it back', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the same code, by mouse');
    await page.goto('/');
    await still(page);
    const box = await link(page, 'Writing').boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height * 0.45];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y - 120, { steps: 6 });
    await expect(root(page)).toHaveClass(/\bholding\b/);
    await page.mouse.up();
    await expect(root(page)).not.toHaveClass(/\bholding\b/);
    await page.mouse.move(4, 4);
    await expect(page, 'letting go isn’t choosing').toHaveURL('/');
    await expect(root(page)).toHaveClass(/\bstill\b/, { timeout: 60_000 });
  });
});

test('the keyboard reaches everything, in order, and Enter opens it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'no keyboard');
  await page.goto('/');
  for (const [name] of LINKS) {
    await page.keyboard.press('Tab');
    await expect(link(page, name)).toBeFocused();
    await expect(link(page, name)).toHaveClass(/\bon\b/);
  }
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/doomscroll');
});
