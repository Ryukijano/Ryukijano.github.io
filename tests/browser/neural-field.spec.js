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

test('motion preference and still expression stop the ambient animation', async ({ page }) => {
  await page.goto('/');
  const layer = page.locator('.neural-field__motion');
  const state = () => layer.evaluate(el => getComputedStyle(el, '::before').animationPlayState);
  await expect.poll(state).toBe('paused');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(state).toBe('running');
  await page.getByRole('combobox', { name: 'Background expression' }).selectOption('still');
  await expect.poll(state).toBe('paused');
  await page.getByRole('combobox', { name: 'Background expression' }).selectOption('calm');
  await expect.poll(state).toBe('running');
  await page.getByRole('button', { name: 'Pause the pictures' }).click();
  await expect.poll(state).toBe('paused');
});
