import { expect, test } from '@playwright/test';

test('camera views frame the garage from above, the front, inside and on a selection', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('tab', { name: 'Plan settings' }).click();
  await page.getByRole('button', { name: /Garage RN105/ }).click();
  await expect(page.locator('.room-area')).toHaveCount(2);

  const views = page.getByRole('toolbar', { name: 'Camera views' });
  await expect(views.getByRole('button', { name: 'Focus' })).toBeDisabled();
  for (const name of ['Top', 'Front', 'Inside']) {
    await views.getByRole('button', { name }).click();
    await expect(views.getByRole('button', { name })).toHaveClass(/on/);
    await page.waitForTimeout(2500);
    await page.locator('.viewer3d').screenshot({ path: `test-results/view-${name.toLowerCase()}.png` });
  }

  // Columns sit on top of the walls in 2D; whatever is hit, something gets selected.
  await page.locator('[data-wall]').first().click({ force: true });
  await views.getByRole('button', { name: 'Focus' }).click();
  await page.waitForTimeout(2500);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/view-focus.png' });

  await page.getByRole('button', { name: 'Fit' }).click();
  // Fit is the overview.
  await expect(views.locator('button.on')).toHaveText('Overview');
  expect(errors).toEqual([]);
});
