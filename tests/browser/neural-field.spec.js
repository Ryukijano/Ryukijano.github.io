import { expect, test } from '@playwright/test';

test('background expression persists, and every page has exactly one field', async ({ page }) => {
  await page.goto('/');
  const expression = page.getByRole('combobox', { name: 'Background expression' });
  await expression.selectOption('vibrant');
  await expect(page.locator('html')).toHaveAttribute('data-expression', 'vibrant');
  await expect(page.locator('.neural-field')).toHaveCount(1);
  await page.getByRole('link', { name: 'Research', exact: true }).first().click();
  await expect(page.getByRole('combobox', { name: 'Background expression' })).toHaveValue('vibrant');
  await expect(page.locator('.neural-field')).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Background expression' })).toHaveValue('vibrant');
});

test('motion preference and Still stop the actual aurora canvas', async ({ page }) => {
  await page.goto('/');
  const canvas = page.locator('.neural-field__canvas');
  await expect(page.locator('.neural-field')).toHaveAttribute('data-playing', 'false');
  await expect(canvas).not.toHaveAttribute('data-running', 'true');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(canvas).toHaveAttribute('data-running', 'true');
  await expect(canvas).toHaveAttribute('data-ready', 'true');
  await page.getByRole('combobox', { name: 'Background expression' }).selectOption('still');
  await expect(canvas).toHaveAttribute('data-running', 'false');
  await page.getByRole('combobox', { name: 'Background expression' }).selectOption('vibrant');
  await expect(canvas).toHaveAttribute('data-running', 'true');
  await page.getByRole('button', { name: 'Pause the pictures' }).click();
  await expect(canvas).toHaveAttribute('data-running', 'false');
});

test('the reference ribbons visibly evolve, and vibrant dock fits a narrow phone', async ({ page }) => {
  await page.setViewportSize({width:320,height:568});
  await page.goto('/');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.getByRole('combobox',{name:'Background expression'}).selectOption('vibrant');
  const canvas = page.locator('.neural-field__canvas');
  await expect(canvas).toHaveAttribute('data-ready','true');
  const frame=()=>canvas.evaluate(el=>el.toDataURL());
  const first=await frame();
  await expect.poll(frame).not.toBe(first);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('combobox',{name:'Background expression'}).selectOption('still');
  await expect(canvas).toHaveAttribute('data-running','false');
});
