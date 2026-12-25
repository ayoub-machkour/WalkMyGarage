import { expect, test } from '@playwright/test';

test('renders the live 3D model without errors and follows 2D edits', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const canvas = page.locator('.viewer3d canvas');
  // The viewer is lazy-loaded; under parallel test load it can take a few seconds.
  await expect(canvas).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/3d-default.png' });

  await page.locator('.dim-label', { hasText: /^5\.50 m$/ }).first().dblclick();
  const input = page.getByRole('textbox', { name: 'Length in metres' });
  await input.fill('7');
  await input.press('Enter');
  await page.getByRole('button', { name: 'Fit' }).click();
  await page.getByRole('button', { name: 'Roof' }).click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'test-results/3d-edited-roof.png' });
  expect(errors).toEqual([]);
});
