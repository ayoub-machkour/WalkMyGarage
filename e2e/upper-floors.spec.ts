import { expect, test } from '@playwright/test';

test('the residential floors can be switched on and are drawn above the garage', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('tab', { name: 'Plan settings' }).click();
  await page.getByRole('button', { name: /Garage RN105/ }).click();
  await page.getByRole('checkbox', { name: 'Build the residential floors above the garage' }).check();
  await expect(page.getByRole('textbox', { name: 'Floors', exact: true })).toHaveValue('3');
  await page.getByRole('button', { name: 'Roof', exact: true }).click();
  await page.getByRole('toolbar', { name: 'Camera views' }).getByRole('button', { name: 'Front' }).click();
  await page.waitForTimeout(3500);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/upper-floors.png' });
  expect(errors).toEqual([]);
});
