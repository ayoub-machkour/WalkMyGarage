import { expect, test } from '@playwright/test';
import { place } from './helpers';

test.beforeEach(async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('an object can be cropped by typing the amount and reset', async ({ page }) => {
  await place(page, 'Long table', 3, 3);
  const left = page.getByRole('textbox', { name: 'Crop left m', exact: true });
  await left.fill('0.2');
  await left.press('Enter');
  await expect(left).toHaveValue(/0\.2/);
  await expect(page.locator('clipPath[id^="crop-"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Reset crop' }).click();
  await expect(page.locator('clipPath[id^="crop-"]')).toHaveCount(0);
});

test('a sink placed in a block asks to cut a hole, and can keep it solid', async ({ page }) => {
  await place(page, 'Custom block', 3, 3);
  await place(page, 'Sink (compact)', 3, 3);
  const popup = page.getByRole('dialog', { name: 'Cut a hole for the sink' });
  await expect(popup).toBeVisible();
  await popup.getByRole('button', { name: 'Cut the hole' }).click();
  await expect(popup).toBeHidden();
  await expect(page.getByLabel('Cut a hole in the block for this sink')).toBeChecked();
  await page.getByLabel('Cut a hole in the block for this sink').uncheck();
  await expect(popup).toBeVisible();
  await popup.getByRole('button', { name: 'Keep the block solid' }).click();
  await expect(popup).toBeHidden();
});
