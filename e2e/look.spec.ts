import { expect, test } from '@playwright/test';

test('furnished starter plan renders with materials and no errors', async ({ page }) => {
  // Headless Chromium renders WebGL on the CPU, so soft shadows make each frame slow.
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  for (const name of ['Banquette', 'Round table', 'Bistro chair', 'Plant', 'Counter']) {
    await page.getByRole('button', { name: `Add ${name}` }).click();
    // Spread items out: nudge the newly placed (selected) item.
    await page.keyboard.press(name === 'Counter' ? 'Shift+ArrowUp' : 'ArrowRight');
  }
  await page.getByRole('button', { name: 'Fit' }).click();
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'test-results/look-starter.png' });
  expect(errors).toEqual([]);
});
