import { expect, test } from '@playwright/test';
import { place } from './helpers';

test('furnished café corner renders with materials and no errors', async ({ page }) => {
  // Headless Chromium renders WebGL on the CPU, so soft shadows make each frame slow.
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // Starter plan: left room spans x 0..5.5, y 0..7.
  await place(page, 'Back bar', 2.6, 0.35);
  await place(page, 'Café counter', 2.6, 1.6);
  await place(page, 'Espresso machine', 2.0, 1.45, 180);
  await place(page, 'Pastry vitrine', 4.6, 1.6);
  await place(page, 'Drinks fridge', 5.05, 0.45);
  await place(page, 'Round table', 1.5, 4.2);
  await place(page, 'Bistro chair', 1.5, 4.85, 180);
  await place(page, 'Bistro chair', 1.5, 3.55);
  await place(page, 'Banquette', 3.8, 6.55, 180);
  await place(page, 'Square table', 3.8, 5.8);
  await place(page, 'Glass display case', 0.4, 2.6, 90);
  await place(page, 'Plant', 0.5, 6.4);
  await place(page, 'Pendant lamp', 1.5, 4.2);

  await page.getByRole('button', { name: 'Fit' }).click();
  await page.locator('.plan-editor svg').click({ position: { x: 5, y: 5 } });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: 'test-results/look-cafe.png' });
  expect(errors).toEqual([]);
});
