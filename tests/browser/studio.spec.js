/**
 * The studio: one drawing on the bench, five sheets and two papers to print it
 * on, three ways to take it home, and all thirty on the wall. Its script is
 * fetched when it is wanted, so getting there and back is tested here as well.
 */
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import { DRAWINGS } from '../../src/data/drawings.js';
import { FORMATS } from '../../src/kinetic/plate.js';
import { watching } from '../../src/kinetic/pace.js';
import walk from '../../src/kinetic/scenes/quantum-walk.js';
import { STOCKS } from '../../src/kinetic/sheet.js';
import { SAME, hold, off, opened, settle, stepAt, transport } from './live.js';

const IDS = Object.keys(DRAWINGS);
const WALK = DRAWINGS['quantum-walk'].name;
const FILM = `Film, ${Math.round(watching(walk))} s`;
/** The five sheets and their sizes. The first is the figure alone, as it hangs on a case study. */
const SHEETS = { Figure: [640, 400], ...Object.fromEntries(Object.entries(FORMATS).map(([name, { size }]) => [name, size])) };

const choice = (page, group) => page.getByRole('group', { name: group });
const choose = async (page, group, name) => {
  const button = choice(page, group).getByRole('button', { name, exact: true });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(choice(page, group).locator('[aria-pressed="true"]')).toHaveCount(1);
};
const canvas = (page) => page.locator('.bench__sheet canvas');
const shape = ([w, h]) => w / h;

/** Presses one of the three under Take, and waits for the file. */
const take = async (page, name) => {
  const [download] = await Promise.all([page.waitForEvent('download'), choice(page, 'Take').getByRole('button', { name }).click()]);
  expect(await download.failure()).toBeNull();
  return { name: download.suggestedFilename(), bytes: await readFile(await download.path()) };
};

/** The words of an SVG in the order they are set, as one line. */
const wordsOf = (svg) => [...svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map(([, words]) => words).join(' ').replaceAll('&amp;', '&');

test.describe('the bench', () => {
  test('each sheet is its own shape, and never wider than the screen', async ({ page }) => {
    await page.goto('/studio/quantum-walk');
    const { width: own, height } = page.viewportSize();
    for (const width of own < 400 ? [own, 320] : [own]) {
      await page.setViewportSize({ width, height });
      await settle(page);
      for (const [sheet, size] of Object.entries(SHEETS)) {
        await choose(page, 'Sheet', sheet);
        // The figure alone has its still, and a sheet to print has to be drawn.
        if (sheet !== 'Figure') {
          await expect(canvas(page)).toBeVisible();
          const drawn = () => canvas(page).evaluate((el) => el.width / el.height);
          await expect.poll(drawn, `${sheet} at ${width}px is drawn out of shape`).toBeCloseTo(shape(size), 1);
        }
        const bench = () => page.locator('.bench__sheet .drawing').boundingBox();
        const ratio = async () => {
          const box = await bench();
          return box.width / box.height;
        };
        // With less motion asked for, a change of shape shows a frame late.
        await expect.poll(ratio, `${sheet} at ${width}px`).toBeCloseTo(shape(size), 1);
        const box = await bench();
        expect(box.x, `${sheet} at ${width}px`).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, `${sheet} at ${width}px`).toBeLessThanOrEqual(width);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `${sheet} at ${width}px overflows by ${overflow}px`).toBeLessThanOrEqual(0);
      }
    }
  });

  test('the paper is chosen for the drawing, and the page keeps its own', async ({ page }) => {
    await page.goto('/studio/quantum-walk');
    await settle(page);
    const paper = () =>
      canvas(page).evaluate((el) => `#${[...el.getContext('2d').getImageData(2, 2, 1, 1).data].slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('')}`);
    await choose(page, 'Sheet', '1:1');
    await expect.poll(paper).toBe(STOCKS.light.paper);
    await choose(page, 'Paper', 'Dark');
    await expect.poll(paper).toBe(STOCKS.dark.paper);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    // The still under it is the same stock, for when the canvas is not there.
    await choose(page, 'Sheet', 'Figure');
    await expect(page.locator('.bench__sheet .ink__still--dark')).toBeVisible();
    await expect(page.locator('.bench__sheet .ink__still--light')).toBeHidden();
    // And it stays as it was chosen when the page goes the other way.
    await choose(page, 'Paper', 'Light');
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect.poll(paper).toBe(STOCKS.light.paper);
  });

  test('what is set on it stays set for the next drawing', async ({ page }) => {
    await page.goto('/studio');
    await settle(page);
    const [first, , third] = IDS;
    await expect(page.locator('.wall [aria-current="page"]')).toHaveAttribute('href', `/studio/${first}`);
    await choose(page, 'Sheet', '4:5');
    await choose(page, 'Paper', 'Dark');
    await page.locator(`.wall a[href="/studio/${third}"]`).click();
    await expect(page.getByRole('heading', { level: 2, name: DRAWINGS[third].name, exact: true })).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(DRAWINGS[third].name));
    await expect(page.locator('.wall [aria-current="page"]')).toHaveAttribute('href', `/studio/${third}`);
    await settle(page);
    for (const [group, name] of [['Sheet', '4:5'], ['Paper', 'Dark']]) {
      await expect(choice(page, group).getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
    }
    await expect.poll(() => canvas(page).evaluate((el) => el.width / el.height)).toBeCloseTo(4 / 5, 1);
  });
});

test('each of the thirty is the same picture live as it is printed', async ({ page }) => {
  // One program and two pens: SVG for the still, and a canvas for everything
  // else. Where they part, the figure jumps as the canvas takes over.
  test.setTimeout(90_000);
  await page.goto('/studio');
  const jumps = [];
  for (const [id, { name }] of Object.entries(DRAWINGS)) {
    const { default: scene } = await import(`../../src/kinetic/scenes/${id}.js`);
    await page.locator(`.wall a[href="/studio/${id}"]`).click();
    const { slider, at } = transport(page, name);
    await expect(slider).toBeEnabled();
    for (const t of [0, scene.still]) await slider.fill(String(t));
    await expect.poll(at).toBe(scene.still);
    const printed = await page.locator('.bench__sheet .ink__still--light').getAttribute('src');
    const still = await (await page.request.get(printed)).text();
    const by = () => off(canvas(page), still);
    // A moment for its lettering, and then it is as near as it will get.
    await expect.poll(by, { timeout: 1500 }).toBeLessThan(SAME).catch(() => {});
    if ((await by()) >= SAME) jumps.push(`${name}, by ${Math.round(await by())} of 255`);
  }
  expect(jumps).toEqual([]);
});

test.describe('to take home', () => {
  test('a frame of every sheet as a PNG and as an SVG, named for what is on it', async ({ page }) => {
    // A tall sheet is small in a low window, and there a line is thinner than a
    // pixel, so how dark it comes out depends on where it falls on the grid.
    await page.setViewportSize({ width: page.viewportSize().width, height: 1600 });
    await page.goto('/studio/quantum-walk');
    await settle(page);
    const { slider, at } = transport(page, WALK);
    await slider.fill('6');
    await expect.poll(at).toBe(6);
    for (const [sheet, [width, height]] of Object.entries(SHEETS)) {
      await choose(page, 'Sheet', sheet);
      const stock = sheet === '9:16' ? 'dark' : 'light';
      await choose(page, 'Paper', stock === 'dark' ? 'Dark' : 'Light');
      await expect.poll(() => canvas(page).evaluate((el) => el.width / el.height)).toBeCloseTo(width / height, 1);
      const name = ['quantum-walk', ...(sheet === 'Figure' ? [] : [sheet.replace(':', 'x')]), stock].join('-');

      const png = await take(page, 'PNG');
      expect(png.name).toBe(`${name}.png`);
      // Two dots to a pixel for a sheet to print, and four for the figure alone.
      const fine = sheet === 'Figure' ? 4 : 2;
      expect(await sharp(png.bytes).metadata()).toMatchObject({ format: 'png', width: width * fine, height: height * fine });
      const svg = await take(page, 'SVG');
      expect(svg.name).toBe(`${name}.svg`);
      expect(await sharp(svg.bytes).metadata()).toMatchObject({ format: 'svg', width, height });
      expect(await off(canvas(page), svg.bytes), `${svg.name} is not what is on the bench`).toBeLessThan(SAME);
      expect(await off(await opened(page, png.bytes), svg.bytes), `${png.name} is not the same as ${svg.name}`).toBeLessThan(SAME);

      const file = svg.bytes.toString();
      // It has to look the same on a machine without these fonts and with no
      // network, so every face it sets is inside it and nothing is fetched.
      const carried = new Set([...file.matchAll(/@font-face\{font-family:'([^']+)'/g)].map(([, family]) => family));
      const set = new Set([...file.matchAll(/font-family="'?([^"',]+)/g)].map(([, family]) => family));
      expect(set.size).toBeGreaterThan(0);
      for (const family of set) expect([...carried], name).toContain(family);
      expect(file.replaceAll('http://www.w3.org/2000/svg', '')).not.toMatch(/https?:/);
      // The sheet to print says what it is, where it has got to and whose it is.
      if (sheet !== 'Figure') {
        const words = wordsOf(file);
        for (const line of [WALK, stepAt(walk, 6), 'ryukijano.github.io/studio/quantum-walk']) expect(words, name).toContain(line);
      }
    }
  });

  test('a frame taken at once is the sheet that was asked for, in the right faces', async ({ page }) => {
    // The button works as soon as the drawing is here, and the drawing's own
    // face and the sheet to print may still be on their way.
    const face = await hold(page, /\/fonts\/ibm-plex-mono-400\.woff2$/);
    const plate = await hold(page, /\/assets\/plate-[\w-]+\.js$/);
    await page.goto('/studio/quantum-walk');
    await expect(transport(page, WALK).slider).toBeEnabled();
    const [first] = await Promise.all([take(page, 'PNG'), page.waitForTimeout(500).then(face.send)]);
    await page.evaluate(() => document.fonts.load('12px "IBM Plex Mono"'));
    await page.waitForTimeout(200);
    const second = await take(page, 'PNG');
    expect.soft(first.bytes.equals(second.bytes), 'it was lettered in a stand-in').toBe(true);

    await choice(page, 'Sheet').getByRole('button', { name: '16:9' }).click();
    const [sheet] = await Promise.all([take(page, 'PNG'), page.waitForTimeout(500).then(plate.send)]);
    const [width, height] = SHEETS['16:9'];
    expect(await sharp(sheet.bytes).metadata(), `${sheet.name} is another sheet`).toMatchObject({ width: width * 2, height: height * 2 });
  });

  test('a film of the whole loop', async ({ page }) => {
    // It is filmed at the pace it plays, so this takes as long as watching it.
    test.setTimeout(60_000);
    await page.goto('/studio/quantum-walk');
    await settle(page);
    const { at, button } = transport(page, WALK);
    const film = await take(page, FILM);
    expect(film.name).toMatch(/^quantum-walk-light\.(mp4|webm)$/);
    const kind = film.name.endsWith('mp4') ? film.bytes.subarray(4, 8).toString() : film.bytes.subarray(0, 4).toString('hex');
    expect(kind, 'it is not what its name says').toBe(film.name.endsWith('mp4') ? 'ftyp' : '1a45dfa3');
    expect(film.bytes.length).toBeGreaterThan(200_000);
    // The bench is handed back at rest.
    await expect(choice(page, 'Take').getByRole('button', { name: FILM })).toBeVisible();
    await expect(button).toHaveAccessibleName(`Play: ${WALK}`);
    expect(await at()).toBeGreaterThan(walk.seconds - 0.5);
  });

  test('a film can be stopped, and then nothing is kept', async ({ page }) => {
    const files = [];
    page.on('download', (file) => files.push(file.suggestedFilename()));
    await page.goto('/studio/quantum-walk');
    await settle(page);
    const { at } = transport(page, WALK);
    await choice(page, 'Take').getByRole('button', { name: FILM }).click();
    const stop = choice(page, 'Take').getByRole('button', { name: 'Stop filming' });
    await expect(stop).toBeVisible();
    // It starts from the first moment, and the bench follows the film.
    await expect.poll(async () => (await at()) > 0.3 && (await at()) < 8).toBe(true);
    await stop.click();
    await expect(choice(page, 'Take').getByRole('button', { name: FILM })).toBeVisible();
    const stopped = await at();
    await page.waitForTimeout(500);
    expect(await at()).toBe(stopped);
    expect(files).toEqual([]);
  });
});

test.describe('getting there', () => {
  const SCRIPT = /\/assets\/StudioPage-[\w-]+\.js$/;
  const door = (page) => page.getByRole('link', { name: 'Open the studio' });
  const title = (page) => page.getByRole('heading', { level: 1 });

  test('from the home page and back to the same place, on the same page load', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => (window.stayed = true));
    for (const [link, name] of [[door(page), DRAWINGS[IDS[0]].name], [page.locator('.wall a').nth(12), DRAWINGS[IDS[12]].name]]) {
      await link.hover();
      const from = await page.evaluate(() => window.scrollY);
      expect(from).toBeGreaterThan(1000);
      await link.click();
      await expect(title(page)).toHaveText('Kinetic Studio');
      await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
      await settle(page);
      await page.goBack();
      await expect(title(page)).toHaveText(/Gyanateet\s+Dutta/);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(from);
    }
    expect(await page.evaluate(() => window.stayed), 'the page was loaded afresh').toBe(true);
  });

  test('the page being left stays up until the studio has come', async ({ page }) => {
    const { asked, send } = await hold(page, SCRIPT);
    await page.goto('/');
    await door(page).click();
    await asked;
    await page.waitForTimeout(300);
    await expect(title(page)).toHaveText(/Gyanateet\s+Dutta/);
    await expect(door(page)).toBeInViewport();
    send();
    await expect(title(page)).toHaveText('Kinetic Studio');
  });

  test('a reader who has turned back by then is not taken there', async ({ page }) => {
    const { asked, send } = await hold(page, SCRIPT);
    await page.goto('/');
    await door(page).click();
    await asked;
    await page.goBack();
    const came = page.waitForResponse(SCRIPT);
    send();
    await (await came).finished();
    await page.waitForTimeout(300);
    await expect(page).toHaveURL('/');
    await expect(title(page)).toHaveText(/Gyanateet\s+Dutta/);
  });

  test('a link straight to a drawing shows the printed page while the script comes', async ({ page }) => {
    const { asked, send } = await hold(page, SCRIPT);
    const faults = [];
    page.on('pageerror', ({ message }) => faults.push(message));
    page.on('console', (line) => line.type() === 'error' && faults.push(line.text()));
    await page.goto('/studio/quantum-walk');
    await asked;
    const { slider } = transport(page, WALK);
    await expect(page.getByRole('heading', { level: 2, name: WALK, exact: true })).toBeVisible();
    await expect(page.locator('.bench__sheet .ink__still--light')).toBeVisible();
    await expect(slider).toBeDisabled();
    send();
    await expect(slider).toBeEnabled();
    expect(faults, 'the page was not the one that was printed').toEqual([]);
  });

  test('a script that is lost on the way is a page load, not a blank page', async ({ page }) => {
    let lost = 0;
    await page.route(SCRIPT, (route) => {
      lost += 1;
      return lost === 1 ? route.abort() : route.continue();
    });
    await page.goto('/');
    await door(page).click();
    await expect(title(page)).toHaveText('Kinetic Studio');
    await settle(page);
    expect(lost).toBe(2);
  });

  for (const path of ['/studio/nothing-of-the-kind', '/studio/sunrise', '/work/nothing-of-the-kind']) {
    test(`${path} says that there is nothing there`, async ({ page, baseURL }) => {
      // GitHub Pages answers an unknown address with 404.html, and the preview
      // server does not, so it is given a hand.
      await page.route(`**${path}`, async (route) => route.fulfill({ response: await route.fetch({ url: `${baseURL}/404.html` }), status: 404 }));
      const faults = [];
      page.on('pageerror', ({ message }) => faults.push(message));
      await page.goto(path);
      await settle(page);
      await expect(page.locator('.drawing[data-drawing="study-wave"]')).toBeVisible();
      await page.getByRole('button', { name: 'Switch to dark mode' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await expect(title(page)).toHaveText('This path isn’t on the site.');
      await expect(page.locator('.bench')).toHaveCount(0);
      expect(faults).toEqual([]);
    });
  }
});
