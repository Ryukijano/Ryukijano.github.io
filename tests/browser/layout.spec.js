/**
 * Layout assertions at the viewports where this design actually breaks: the
 * 899px breakpoint where the prints move above the text, and the 720px one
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
// is a single flex row that does not wrap. Of the thirty benches in the studio,
// the one for the warps has the longest label on its knob.
const ROUTES = [
  '/',
  '/work',
  '/tools',
  '/studio',
  '/studio/warps',
  '/figures',
  '/research',
  '/playground',
  '/writing',
  '/about',
  '/persona/ryoushi',
  '/work/aims-surgical-phase-detection',
  '/work/cuda-blackwell-labs',
  '/work/city-of-london-quantum-hackathon',
  '/notes/beige-pc',
];

for (const { w, h, note } of VIEWPORTS) {
  test.describe(`${w}x${h} (${note})`, () => {
    for (const route of ROUTES) {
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
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      const print = await page.locator('.hero .ink__sheet').boundingBox();
      expect(print.width).toBeGreaterThanOrEqual(300);
      expect(print.height).toBeGreaterThanOrEqual(240);
      const name = await page.locator('.hero__name').boundingBox();
      expect(name.y + name.height, 'the name is below the fold').toBeLessThanOrEqual(h);
    });
  });
}

test.describe('the interior atmosphere', () => {
  test('each subject hangs its own motif in the same box', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [route, motif] of [
      ['/work/aims-surgical-phase-detection', 'film'],
      ['/work/quantumforge', 'lattice'],
      ['/work/cuda-blackwell-labs', null],
      ['/notes/beige-pc', null],
    ]) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const atmo = page.locator('.atmo');
      if (motif) {
        await expect(atmo).toHaveAttribute('data-motif', motif);
      } else {
        expect(await atmo.getAttribute('data-motif'), `${route} should keep the default wave`).toBeNull();
      }
      // The motif box never moves: same ink, same opacity, only the mask swaps.
      const box = await page.locator('.atmo__engraving').boundingBox();
      expect(box.width, `${route} motif width`).toBeGreaterThan(0);
      expect(box.width, `${route} motif width`).toBeLessThanOrEqual(25 * 16 + 1);
    }
  });

  test('fibre and motif hide below 900px and never scroll the page', async ({ page }) => {
    for (const [w, h] of [[899, 800], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      for (const route of ['/notes/beige-pc', '/work/quantumforge', '/figures']) {
        await page.goto(route);
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator('.atmo__fibre')).toBeHidden();
        await expect(page.locator('.atmo__engraving')).toBeHidden();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `${route} at ${w}px overflows by ${overflow}px`).toBeLessThanOrEqual(1);
      }
    }
  });

  test('the fibre is clipped out of the sheet on both measures', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of ['/notes/beige-pc', '/figures']) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const clip = await page.locator('.atmo__fibre').evaluate((el) => getComputedStyle(el).clipPath);
      expect(clip, `${route} fibre lost its clip`).not.toBe('none');
      expect(clip, `${route} fibre clip`).toMatch(/polygon/);
    }
  });
});

test.describe('the engraving stays in the margin', () => {
  test('the engraving paints no pixel inside a wide sheet at 1440', async ({ page }) => {
    // Pixel, not geometry: a clip-path leaves the bounding box where it was,
    // so only the rendered sheet says whether the engraving still shows.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/figures');
    await page.evaluate(() => document.fonts.ready);
    const sheet = await page.locator('main.route').boundingBox();
    const clip = { x: Math.round(sheet.x), y: 0, width: Math.round(sheet.width), height: 900 };
    const shown = await page.screenshot({ clip, animations: 'disabled' });
    await page.addStyleTag({ content: '.atmo__engraving { visibility: hidden !important; }' });
    const hidden = await page.screenshot({ clip, animations: 'disabled' });
    expect(Buffer.compare(shown, hidden), 'the engraving paints inside the sheet').toBe(0);
  });
});

test.describe('the opening fills one desktop screen', () => {
  for (const [w, h] of [[1024, 820], [1366, 768], [1440, 900], [1920, 1080]]) {
    test(`at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      const hero = await page.locator('.hero').boundingBox();
      expect(Math.abs(hero.y + hero.height - h)).toBeLessThanOrEqual(2);
      const first = await page.locator('.hero__first').last().boundingBox();
      expect(first.y + first.height, 'the opening line runs past its own section').toBeLessThanOrEqual(h);
      const name = await page.locator('.hero__name').boundingBox();
      const print = await page.locator('.hero .ink__sheet').boundingBox();
      expect(name.x + name.width, 'the name runs under the print').toBeLessThanOrEqual(print.x);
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
    await page.locator('.cartouche a').click();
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
    await page.getByRole('button', { name: 'Clear' }).click();
    for (const column of [1, 2, 3]) {
      await page.getByRole('switch', { name: new RegExp(`^Qubit row 3, column ${column}`) }).focus();
      await page.keyboard.press('Space');
    }
    await expect(page.locator('.toy__verdict')).toContainText('Fooled');
    // A whole row lights nothing, so there is no correction to blame.
    for (const column of [4, 5]) {
      await page.getByRole('switch', { name: new RegExp(`^Qubit row 3, column ${column}`) }).focus();
      await page.keyboard.press('Space');
    }
    await expect(page.locator('.toy__verdict')).toContainText('no check is lit');
    await page.getByRole('button', { name: 'Run 2,000 trials' }).click();
    await expect(page.locator('.toy__panel .toy__result')).toContainText('% of trials');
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
    await page.goto('/');
    await page.getByRole('link', { name: 'Research', exact: true }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Research');
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Gyanateet\s+Dutta/);
    expect(new URL(page.url()).pathname).toBe('/');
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

test.describe('theme control', () => {
  test('the wordmark and switch do not collide on a narrow phone', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/research');
    await page.evaluate(() => document.fonts.ready);
    const wordmark = await page.locator('.site-nav__wordmark').boundingBox();
    const links = await page.locator('.site-nav__links').boundingBox();
    const toggle = await page.locator('.site-nav__theme').boundingBox();
    expect(wordmark.y + wordmark.height).toBeLessThanOrEqual(links.y);
    expect(toggle.x + toggle.width).toBeLessThanOrEqual(320);
  });

  test('follows the system preference without a saved choice', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible();
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('persists a manual choice across routes and reloads', async ({ page }) => {
    await page.goto('/');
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
