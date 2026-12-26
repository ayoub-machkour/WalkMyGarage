import { expect, test, type Page } from '@playwright/test';
import { place } from './helpers';

async function newRoom(page: Page, size: string) {
  await page.getByRole('button', { name: 'New' }).click();
  const box = (await page.getByRole('application', { name: '2D plan editor' }).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2 - 100, box.y + box.height / 2 - 80);
  await page.mouse.move(box.x + box.width / 2 + 50, box.y + box.height / 2 + 50);
  await page.keyboard.type(size);
  await page.keyboard.press('Enter');
}

test.beforeEach(async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('select all objects and duplicate them together', async ({ page }) => {
  await place(page, 'Chair', 1, 1);
  await place(page, 'Chair', 3, 1);
  await page.keyboard.press('Control+a');
  await expect(page.getByText('2 objects selected')).toBeVisible();
  await page.getByRole('button', { name: 'Duplicate all' }).click();
  await expect(page.getByText('2 objects selected')).toBeVisible();
  await page.keyboard.press('Control+a');
  await expect(page.getByText('4 objects selected')).toBeVisible();
  // Ctrl+D copies the selection too.
  await page.keyboard.press('Control+d');
  await page.keyboard.press('Control+a');
  await expect(page.getByText('8 objects selected')).toBeVisible();
});

test('two walls get a relations pop-up with parallel and fixed walls', async ({ page }) => {
  await newRoom(page, '5x4');
  const walls = page.locator('[data-wall]');
  await walls.nth(0).click();
  await walls.nth(1).click({ modifiers: ['Shift'] });
  const popup = page.getByRole('dialog', { name: 'Wall relations' });
  await expect(popup).toBeVisible();
  await expect(popup.getByRole('status')).toContainText('90.0°');
  await popup.getByRole('button', { name: 'Parallel' }).click();
  await expect(popup.getByRole('status')).toContainText('0.0°');
  await popup.getByRole('button', { name: 'Fix both walls' }).click();
  await expect(popup.getByRole('button', { name: 'Unfix both walls' })).toBeVisible();
  // A fixed wall shows its state in its own panel and cannot be edited.
  await walls.nth(0).click();
  await expect(page.getByLabel('Fixed (never moves or changes)')).toBeChecked();
  await expect(page.getByRole('textbox', { name: 'Length m', exact: true })).toBeDisabled();
});

test('the Measure tool reads the distance between two objects', async ({ page }) => {
  await place(page, 'Chair', 1, 1);
  await place(page, 'Chair', 4, 1);
  await page.getByRole('button', { name: 'Measure', exact: true }).click();
  const chairs = page.locator('[data-item]');
  await chairs.nth(0).click();
  await chairs.nth(1).click();
  const hud = page.getByRole('status', { name: 'Measurement' });
  await expect(hud).toContainText('Closest distance: 2.55 m');
  await expect(hud).toContainText('Centre to centre: 3.00 m');
});

test('a block grows only to the right when asked', async ({ page }) => {
  await place(page, 'Custom block', 2, 2);
  const width = page.getByRole('textbox', { name: 'Width m', exact: true });
  const x = page.getByRole('textbox', { name: 'X m', exact: true });
  const before = Number(await width.inputValue());
  await page.getByRole('radiogroup', { name: 'Width grows' }).getByRole('button', { name: 'Right' }).click();
  await width.fill(String(before + 2));
  await width.press('Enter');
  await expect(x).toHaveValue('3.00');
  await page.getByRole('radiogroup', { name: 'Width grows' }).getByRole('button', { name: 'Left' }).click();
  await width.fill(String(before + 4));
  await width.press('Enter');
  await expect(x).toHaveValue('2.00');
});
