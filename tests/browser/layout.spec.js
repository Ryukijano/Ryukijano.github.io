/**
 * Layout assertions at the viewports where this design actually breaks: the
 * 899px breakpoint where the text goes to one column, and the 720px one
 * where the bar takes two lines.
 */
import { expect, test } from '@playwright/test';
import { settle } from './live.js';

const VIEWPORTS = [
  { w: 320, h: 568, note: 'the narrowest phone still in use' },
  { w: 375, h: 667, note: 'iPhone SE' },
  { w: 390, h: 844, note: 'iPhone 14' },
  { w: 640, h: 800, note: 'the 640px figure breakpoint' },
  { w: 760, h: 1000, note: 'a small tablet, just above the two-line bar' },
  { w: 899, h: 800, note: 'just below the stacked breakpoint' },
  { w: 900, h: 800, note: 'just above it' },
  { w: 900, h: 400, note: 'wide and short' },
  { w: 1194, h: 834, note: 'iPad Pro landscape, a touch device above 899px' },
  { w: 1000, h: 700, note: 'a short laptop window' },
  { w: 1280, h: 420, note: 'a docked-devtools window' },
  { w: 1440, h: 900, note: 'laptop' },
];

// The CUDA case study is a long-form article with an unbreakable PTX
// mnemonic in it: the likeliest page to overflow a phone. The note's kicker
// is a single flex row that does not wrap. Of the drawings, the one for
// the warps has the longest label on its knob.
const ROUTES = [
  '/home',
  '/work',
  '/tools',
  '/research',
  '/playground',
  '/writing',
  '/about',
  '/persona/ryoushi',
  '/work/aims-surgical-phase-detection',
  '/work/cuda-blackwell-labs',
  '/work/branchrt',
  '/work/cuda-kernel-development',
  '/work/pothole-detection-arxiv',
  '/work/city-of-london-quantum-hackathon',
  '/notes/beige-pc',
];

for (const { w, h, note } of VIEWPORTS) {
  test.describe(`${w}x${h} (${note})`, () => {
    for (const route of ['/', ...ROUTES, '/doomscroll', '/music']) {
      test(`${route} does not scroll horizontally`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        await page.goto(route);
        await settle(page);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `${route} overflows by ${overflow}px`).toBeLessThanOrEqual(1);
      });
    }

    test('the opening shows the name and a real picture without scrolling', async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/home');
      await page.evaluate(() => document.fonts.ready);
      const print = await page.locator('.hero .ink__sheet').boundingBox();
      expect(print.width).toBeGreaterThanOrEqual(300);
      expect(print.height).toBeGreaterThanOrEqual(240);
      const name = await page.locator('.hero__name').boundingBox();
      expect(name.y + name.height, 'the name is below the fold').toBeLessThanOrEqual(h);
    });
  });
}

test.describe('the picture runs across the top, and the name stands under it on the first screen', () => {
  for (const [w, h] of [[1024, 820], [1366, 768], [1440, 900], [1920, 1080]]) {
    test(`at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      for (const [route, title] of [['/home', '.hero__name'], ['/work', '.head__title'], ['/about', '.head__title']]) {
        await page.goto(route);
        await page.evaluate(() => document.fonts.ready);
        const print = await page.locator('.ink__sheet').first().boundingBox();
        expect(print.x, `${route} starts at the edge`).toBe(0);
        expect(print.width, `${route} goes right across`).toBeGreaterThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth) - 1);
        const name = await page.locator(title).boundingBox();
        expect(name.y, `${route} has its name on the paper`).toBeGreaterThanOrEqual(print.y + print.height);
        expect(name.y + name.height, `${route} has its name in view`).toBeLessThanOrEqual(h);
      }
    });
  }
});

test.describe('the work filters', () => {
  test('narrow the list, keep the address in step, and answer an old link', async ({ page }) => {
    await page.goto('/work');
    const rows = page.locator('.catalog__row');
    const all = await rows.count();
    await page.getByRole('button', { name: /^Quantum Computing/ }).click();
    const quantum = await rows.count();
    expect(quantum).toBeGreaterThan(0);
    expect(quantum).toBeLessThan(all);
    expect(new URL(page.url()).search).toBe('?subject=quantum');
    // Overlap: a systems project that is also quantum work.
    await expect(page.getByRole('link', { name: 'CUDA Kernel Development' })).toBeVisible();
    await page.reload();
    await expect(rows).toHaveCount(quantum);
    await page.goto('/persona/ryoushi');
    await expect(rows).toHaveCount(quantum);
    await page.getByRole('button', { name: /^Everything/ }).click();
    await expect(rows).toHaveCount(all);
  });

  test('a case study links back to its subject', async ({ page }) => {
    await page.goto('/work/quantumforge');
    await page.locator('.byline a').click();
    await expect(page.getByRole('button', { name: /^Quantum Computing/ })).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('the playground', () => {
  test('the 25 qubits are one stop for Tab, and the arrow keys go between them', async ({ page }) => {
    await page.goto('/playground');
    const qubit = (row, column) => page.getByRole('switch', { name: `Qubit row ${row}, column ${column}` });
    await expect(page.locator('.qubit[tabindex="0"]')).toHaveCount(1);
    await qubit(1, 1).focus();
    // Off the edge is nowhere to go.
    for (const key of ['ArrowUp', 'ArrowLeft']) await page.keyboard.press(key);
    await expect(qubit(1, 1)).toBeFocused();
    for (const key of ['ArrowDown', 'ArrowRight', 'ArrowRight']) await page.keyboard.press(key);
    await expect(qubit(2, 3)).toBeFocused();
    await expect(page.locator('.qubit[tabindex="0"]')).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expect(page.locator('.qubit:focus')).toHaveCount(0);
  });

  test('a chain of three along a row fools the decoder, by keyboard', async ({ page }) => {
    await page.goto('/playground');
    const board = page.getByRole('region', { name: 'Fool the decoder' });
    await board.getByRole('button', { name: 'Clear' }).click();
    for (const column of [1, 2, 3]) {
      await page.getByRole('switch', { name: new RegExp(`^Qubit row 3, column ${column}`) }).focus();
      await page.keyboard.press('Space');
    }
    await expect(board.locator('.toy__verdict')).toContainText('Fooled');
    // A whole row lights nothing, so there is no correction to blame.
    for (const column of [4, 5]) {
      await page.getByRole('switch', { name: new RegExp(`^Qubit row 3, column ${column}`) }).focus();
      await page.keyboard.press('Space');
    }
    await expect(board.locator('.toy__verdict')).toContainText('no check is lit');
    await page.getByRole('button', { name: 'Run 2,000 trials' }).click();
    await expect(board.locator('.toy__result')).toContainText('% of trials');
  });

  test('the route gets shorter', async ({ page }) => {
    await page.goto('/playground');
    await page.getByRole('button', { name: 'Untangle' }).click();
    await expect(page.getByText(/swaps, and the route is \d+% shorter/)).toBeVisible();
  });
});

test.describe('keyboard', () => {
  test('the first Tab reaches Skip to content, and it moves focus into #main', async ({ page }) => {
    await page.goto('/work');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    await page.keyboard.press('Enter');
    // The skip link used to scroll without moving focus, which is a broken
    // skip link -- #main now carries tabIndex={-1}.
    const focused = await page.evaluate(() => document.activeElement?.id);
    expect(focused).toBe('main');
  });

  test('focus lands in the content after a client-side navigation', async ({ page }) => {
    await page.goto('/work');
    await page.getByRole('link', { name: 'Dalton Mills VR Reconstruction' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dalton Mills VR Reconstruction');
    // key={path} remounts the tree, so without the effect in App this is BODY
    // and a screen-reader user hears nothing after activating the link.
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('main');
  });

  test('scroll resets on navigation', async ({ page }) => {
    await page.goto('/work');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    await page.getByRole('link', { name: 'Hopfield Networks & TSP' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hopfield Networks & TSP');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('Back returns to the same place in the list', async ({ page }) => {
    await page.goto('/work');
    const title = page.getByRole('link', { name: 'Hopfield Networks & TSP' });
    await title.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(500);
    await title.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hopfield Networks & TSP');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Work');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(before);
  });

  test('history back and forward keep the URL and the heading in agreement', async ({ page }) => {
    await page.goto('/home');
    await page.getByRole('link', { name: 'Research', exact: true }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Research');
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Gyanateet\s+Dutta/);
    expect(new URL(page.url()).pathname).toBe('/home');
    await page.goForward();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Research');
    expect(new URL(page.url()).pathname).toBe('/research');
  });
});

test.describe('hydration', () => {
  test('mounts without a mismatch or any console error', async ({ page }) => {
    const problems = [];
    page.on('console', (m) => {
      if (m.type() === 'error' || /hydrat/i.test(m.text())) problems.push(m.text());
    });
    page.on('pageerror', (e) => problems.push(String(e)));
    for (const route of ROUTES) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      // a client-side hop proves React took over the prerendered markup
      await page.getByRole('link', { name: 'Work', exact: true }).first().click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Work');
    }
    expect(problems.filter((p) => !/favicon/i.test(p))).toEqual([]);
  });
});

test('on Home two picks side by side are the same height, and fill their columns', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/home');
  const all = await page.locator('.pick').evaluateAll((picks) =>
    picks.slice(1).map((pick) => {
      const box = pick.getBoundingClientRect();
      const { left, right, height } = pick.querySelector('.pick__figure').getBoundingClientRect();
      return { in: left - box.left, out: box.right - right, height: Math.round(height) };
    }),
  );
  for (const pick of all) expect(pick).toEqual({ in: 0, out: 0, height: all[0].height });
});

test('the line under the water keeps to one line on a wide screen', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/home');
  const words = page.locator('.optic--strip .caption');
  await words.scrollIntoViewIfNeeded();
  expect(await words.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect().height;
  })).toBeLessThan(30);
});

test.describe('theme control', () => {
  for (const width of [320, 360, 390]) {
    test(`at ${width} the switch stands beside the name and the links keep to one line`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto('/research');
      await page.evaluate(() => document.fonts.ready);
      const wordmark = await page.locator('.site-nav__wordmark').boundingBox();
      const toggle = await page.locator('.site-nav__theme').boundingBox();
      expect(toggle.x).toBeGreaterThan(wordmark.x + wordmark.width);
      expect(toggle.x + toggle.width).toBeLessThanOrEqual(width);
      const links = await page.locator('.site-nav__links a').evaluateAll((all) => all.map((link) => link.getBoundingClientRect().toJSON()));
      expect(new Set(links.map(({ top }) => top)).size, 'the links are on more than one line').toBe(1);
      expect(links[0].top).toBeGreaterThanOrEqual(Math.max(wordmark.y + wordmark.height, toggle.y + toggle.height));
    });
  }

  test('follows the system preference without a saved choice', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/home');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible();
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('persists a manual choice across routes and reloads', async ({ page }) => {
    await page.goto('/home');
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('link', { name: 'Research', exact: true }).first().click();
    await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'Switch to light mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });
});
