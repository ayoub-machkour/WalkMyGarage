import { expect, test } from '@playwright/test';

test('the GPU choice is offered, remembered and restarts the 3D view', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const pick = page.getByRole('combobox', { name: 'Graphics processor' });
  await expect(pick).toHaveValue('high-performance');
  await pick.selectOption('low-power');
  await expect(pick).toHaveValue('low-power');
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Graphics processor' })).toHaveValue('low-power');
  await expect(page.locator('.viewer3d canvas')).toBeVisible();
  expect(errors).toEqual([]);
});
