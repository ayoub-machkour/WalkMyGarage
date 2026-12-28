import { expect, test } from '@playwright/test';
import { place } from './helpers';

test('a base cabinet with shelves can be found, placed under a countertop and drawn in 3D', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await page.getByRole('searchbox', { name: 'Search items' }).fill('cabinet');
  await expect(page.getByRole('button', { name: 'Add Base cabinet (shelves and doors)', exact: true })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search items' }).fill('');

  await place(page, 'Base cabinet (shelves and doors)', 3, 3);
  await expect(page.getByRole('textbox', { name: 'Width m', exact: true })).toHaveValue('0.90');
  await place(page, 'Cash register (POS)', 3, 3);
  await expect(page.getByRole('textbox', { name: 'Width m', exact: true })).toHaveValue('0.38');
  await page.waitForTimeout(1500);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/base-cabinet.png' });
  expect(errors).toEqual([]);
});
