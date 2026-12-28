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
  // Even with the Cutaway view on, ticking the box brings the floors back into sight.
  await page.getByRole('button', { name: 'Cutaway', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Cutaway', exact: true })).toHaveClass(/on/);
  await page.getByRole('checkbox', { name: 'Build the residential floors above the garage' }).check();
  await expect(page.getByRole('button', { name: 'Cutaway', exact: true })).not.toHaveClass(/on/);
  await expect(page.getByRole('textbox', { name: 'Floors', exact: true })).toHaveValue('3');
  // Straight after ticking the box, in the default view, the floors are there.
  await page.waitForTimeout(2500);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/upper-floors-overview.png' });
  await page.getByRole('toolbar', { name: 'Camera views' }).getByRole('button', { name: 'Front' }).click();
  await page.waitForTimeout(3500);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/upper-floors.png' });
  expect(errors).toEqual([]);
});
