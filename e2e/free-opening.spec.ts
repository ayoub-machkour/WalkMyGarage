import { expect, test } from '@playwright/test';

test('a door and a garage door can be placed with no wall drawn first', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'New' }).click();
  const box = (await page.getByRole('application', { name: '2D plan editor' }).boundingBox())!;
  await expect(page.locator('[data-wall]')).toHaveCount(0);

  await page.getByRole('button', { name: 'Door', exact: true }).click();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.4);
  await expect(page.locator('[data-wall]')).toHaveCount(1);

  await page.getByRole('button', { name: 'Garage door' }).click();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6);
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.6);
  await expect(page.locator('[data-wall]')).toHaveCount(2);
});
