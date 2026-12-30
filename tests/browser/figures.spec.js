/**
 * A figure in the text is a picture and its caption, and nothing else. It used
 * to be a card taped or pinned to the page at a slant, and the owner had that
 * taken off, so this holds it off. Both kinds are here: drawings, which draw
 * themselves, and recordings.
 */
import { expect, test } from '@playwright/test';
import { settle } from './live.js';

const RECORDED = '/work/pothole-detection-arxiv';
const DRAWN = '/work/city-of-london-quantum-hackathon';
/** A recording wide enough for the margin, and a drawing. */
const BOTH = '/work/quantumforge';

const boxes = (page) =>
  page.locator('.plate').evaluateAll((all) =>
    all.map((el) => {
      const side = (node) => {
        const { left, right, top, bottom } = node.getBoundingClientRect();
        return { left, right, top, bottom };
      };
      const { transform, boxShadow, backgroundColor, borderTopWidth, paddingLeft } = getComputedStyle(el);
      return {
        style: { transform, boxShadow, backgroundColor, borderTopWidth, paddingLeft },
        parts: [...el.children].map((child) => child.classList[0]),
        whole: side(el),
        picture: side(el.querySelector('.plate__sheet, .drawing')),
        caption: side(el.querySelector('figcaption')),
        column: side(document.querySelector('.print__body-copy')),
      };
    }),
  );

for (const width of [1440, 390]) {
  test(`at ${width}px it hangs straight, with nothing round it and nothing on it`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [RECORDED, DRAWN, BOTH]) {
      await page.goto(route);
      await settle(page);
      const figures = await boxes(page);
      expect(figures.length, route).toBeGreaterThan(0);
      for (const [k, { style, parts, whole, picture, caption }] of figures.entries()) {
        const which = `${route}, figure ${k + 1}`;
        expect(style, which).toEqual({
          transform: 'none',
          boxShadow: 'none',
          backgroundColor: 'rgba(0, 0, 0, 0)',
          borderTopWidth: '0px',
          paddingLeft: '0px',
        });
        // The picture, what drives it if anything does, and the words.
        expect(parts.filter((name) => !['plate__sheet', 'plate__play', 'drawing', 'run', 'plate__slip'].includes(name)), which).toEqual([]);
        expect([picture.left, picture.right], which).toEqual([whole.left, whole.right]);
        expect(caption.left, which).toBe(picture.left);
        expect(caption.top, which).toBeGreaterThan(picture.bottom);
      }
    }
  });
}

test('each says which it is, what it shows and what it may claim', async ({ page }) => {
  await page.goto(RECORDED);
  const slips = page.locator('.plate__slip');
  await expect(slips).toHaveCount(4);
  for (const [k, slip] of (await slips.all()).entries()) {
    await expect(slip).toHaveText(new RegExp(`^Fig\\. ${k + 1} \\S.*\\.$`));
    await expect(slip.locator('.plate__scope')).not.toBeEmpty();
  }
});

test('one with the pixels for it takes some of the margin, where there is a margin', async ({ page }) => {
  const spare = async (width, route) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(route);
    return (await boxes(page)).map(({ whole, column }) => Math.round(column.left - whole.left + whole.right - column.right));
  };
  for (const width of [1440, 1100]) {
    expect(await spare(width, BOTH), `${width}px`).toEqual([240, 240]);
    // 758 pixels wide at the most, so these keep to the column.
    expect(await spare(width, RECORDED), `${width}px`).toEqual([0, 0, 0, 0]);
  }
  for (const width of [1099, 390]) expect(await spare(width, BOTH), `${width}px`).toEqual([0, 0]);
});

test('everything in the column of a project ends on the same edge', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const route of [RECORDED, '/work/cuda-blackwell-labs']) {
    await page.goto(route);
    const edges = await page
      .locator('.print__meta, .print__body-copy, .article__table, .scope, .print__section, .plate:not(.plate--wide)')
      .evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().right)));
    expect(edges.length, route).toBeGreaterThan(5);
    expect(new Set(edges).size, `${route}: ${edges}`).toBe(1);
  }
});
