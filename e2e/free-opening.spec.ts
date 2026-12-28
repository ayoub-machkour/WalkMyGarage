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

test('a door on its own wall lets you set the wall on each side and the depth', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'New' }).click();
  const box = (await page.getByRole('application', { name: '2D plan editor' }).boundingBox())!;
  await page.getByRole('button', { name: 'Door', exact: true }).click();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.4);
  for (const [label, value] of [['Wall at left m', '1.5'], ['Wall at right m', '0.3'], ['Depth m', '0.2'], ['Width m', '0.8']] as const) {
    const field = page.getByRole('textbox', { name: label, exact: true });
    await field.fill(value);
    await field.press('Enter');
    await expect(field).toHaveValue(Number(value).toFixed(2));
  }
  const hide = page.getByRole('checkbox', { name: /Hide the wall around the door/ });
  await expect(hide).toBeChecked();
  await hide.uncheck();
  await expect(hide).not.toBeChecked();
  await expect(page.getByRole('textbox', { name: 'Wall at left m', exact: true })).toHaveValue('1.50');
  await expect(page.getByRole('textbox', { name: 'Wall at right m', exact: true })).toHaveValue('0.30');
});
