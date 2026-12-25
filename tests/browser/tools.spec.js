/**
 * The program on the Tools page. Whatever a reader types there is run, so it
 * has to draw what they meant, say what is wrong when it cannot, and survive
 * the rest.
 */
import { expect, test } from '@playwright/test';
import { drawSvg } from '../../scripts/draw-svg.mjs';
import { EXAMPLE } from '../../src/data/tools.js';
import sunrise from '../../src/kinetic/scenes/sunrise.js';
import { SAME, off, picture, settle, since, transport } from './live.js';

const program = (page) => page.locator('#program');
const verdict = (page) => page.locator('#fault');
const back = (page) => page.locator('.workbench__code button');
const canvas = (page) => page.locator('.workbench__sheet canvas');
const UNTOUCHED = 'Change anything. It runs in this page and is sent nowhere.';
const RUNNING = 'Running your version.';

/** Puts the playhead where the whole sun is out. */
const noon = async (page) => {
  const { slider, at } = transport(page, EXAMPLE.name);
  // It may stand there already, and a slider that is not moved says nothing.
  for (const t of [0, sunrise.still]) {
    await slider.fill(String(t));
    await expect.poll(at).toBe(t);
  }
  await expect(canvas(page)).toBeVisible();
};

/** How far the sheet is, at that moment, from what the shipped program draws. */
const changed = (page) => off(canvas(page), drawSvg(sunrise, sunrise.still));
/** Waits for it to be redrawn, which is a moment after the last key. */
const redrawn = (page) => expect.poll(() => changed(page), 'the edit is not on the sheet').toBeGreaterThan(40);
const restored = (page) => expect.poll(() => changed(page), 'this is not the shipped drawing').toBeLessThan(SAME);

/** Rewrites one line of the program, as a reader would. */
const edit = async (page, from, to) => {
  const text = await program(page).inputValue();
  expect(text, 'the program has changed, and this test has to change with it').toContain(from);
  await program(page).fill(text.replace(from, to));
};

test.describe('the program', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tools');
    await settle(page);
  });

  test('is redrawn as it is edited, where the playhead stands, and can be put back', async ({ page, baseURL }) => {
    const shipped = await program(page).inputValue();
    const { at } = transport(page, EXAMPLE.name);
    await noon(page);
    await restored(page);
    await expect(verdict(page)).toHaveText(UNTOUCHED);
    await expect(back(page)).toBeHidden();

    // It says that nothing typed here is sent, so all the page may ask for is
    // the script that runs it.
    const asked = [];
    page.on('request', (r) => asked.push(r.url()));
    await edit(page, "110, 'seal'", "30, 'seal'");
    await expect(verdict(page)).toHaveText(RUNNING);
    await redrawn(page);
    expect(await at(), 'an edit should not move the playhead').toBe(sunrise.still);
    for (const url of asked) expect(url).toMatch(new RegExp(`^${baseURL}/assets/[\\w-]+\\.js$`));

    await back(page).click();
    await expect(program(page)).toHaveValue(shipped);
    await expect(verdict(page)).toHaveText(UNTOUCHED);
    await expect(back(page)).toBeHidden();
    await restored(page);
  });

  test('says what is wrong with it, and leaves the last version that ran on the sheet', async ({ page }) => {
    await noon(page);
    await edit(page, "110, 'seal'", "30, 'seal'");
    await redrawn(page);
    const small = await picture(canvas(page));

    // Half typed, and then a name that is not there.
    await edit(page, "30, 'seal');", "30, 'seal'");
    await expect(verdict(page)).toHaveText('It does not run yet: missing ) after argument list.');
    await edit(page, "30, 'seal'", "30, 'seal'); sail(");
    await expect(verdict(page)).toHaveText(/^It does not run yet: .+\.$/);
    await edit(page, 'sail(', 'sail();');
    await expect(verdict(page)).toHaveText('It does not run yet: sail is not defined.');
    await noon(page);
    expect(await since(canvas(page), small), 'a program that does not run took the picture with it').toBeLessThan(SAME);

    // A reader who cannot see the sheet is told, and by the field itself.
    await expect(verdict(page)).toHaveAttribute('role', 'status');
    await expect(program(page)).toHaveAccessibleDescription('It does not run yet: sail is not defined.');
    await edit(page, ' sail();', '');
    await expect(verdict(page)).toHaveText(RUNNING);
  });

  test('is stopped when it draws for ever, and the page goes on', async ({ page }) => {
    await edit(page, 'y += 17', 'y += 0');
    await expect(verdict(page)).toHaveText('It does not run yet: that loop does not end.');
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await back(page).click();
    await expect(verdict(page)).toHaveText(UNTOUCHED);
  });

  test('gives the sheet back when it fails at a moment nobody had tried', async ({ page }) => {
    const { slider } = transport(page, EXAMPLE.name);
    await noon(page);
    // It is tried at nine moments before it is run, and 5.7 s is not one of them.
    await edit(page, "110, 'seal');", "30, 'seal');\nif (t > 5.6 && t < 5.9) missing();");
    await redrawn(page);
    await expect(verdict(page)).toHaveText(RUNNING);
    await slider.fill('5.7');
    await expect(verdict(page)).toHaveText('It does not run yet: missing is not defined.');
    // From there on it is drawn by the program that came with the page.
    await noon(page);
    await restored(page);
  });

  test('does not catch the Tab key', async ({ page }) => {
    await program(page).focus();
    await page.keyboard.press('Tab');
    await expect(program(page)).not.toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(program(page)).toBeFocused();
  });
});

test('the page is reached from the home page, and Back goes all the way to the same place', async ({ page }) => {
  const title = page.getByRole('heading', { level: 1 });
  const y = () => page.evaluate(() => window.scrollY);
  await page.goto('/');
  await page.evaluate(() => (window.stayed = true));
  const from = [];
  // The playground is where the home page sends a reader who wants more.
  for (const [link, next] of [[page.getByRole('link', { name: 'More in the playground' }), 'Playground'], [page.locator('main').getByRole('link', { name: 'Tools', exact: true }), 'Tools']]) {
    await link.hover();
    from.push([await title.textContent(), await y()]);
    await link.click();
    await expect(title).toHaveText(next);
    await expect.poll(y).toBe(0);
  }
  await settle(page);
  await expect(program(page)).toBeEditable();
  for (const [name, place] of from.reverse()) {
    await page.goBack();
    await expect(title).toHaveText(name);
    await expect.poll(y).toBe(place);
  }
  expect(await page.evaluate(() => window.stayed), 'a page was loaded afresh').toBe(true);
});
