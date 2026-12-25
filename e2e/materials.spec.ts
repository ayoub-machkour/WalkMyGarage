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

const material = (page: Page) => page.getByRole('combobox', { name: 'Material' });

test('walls and objects take any material, glass included', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await newRoom(page, '4x3');

  await page.getByRole('button', { name: 'Add Round table', exact: true }).click();
  const cx = Number(await page.getByRole('textbox', { name: 'X m', exact: true }).inputValue());
  const cy = Number(await page.getByRole('textbox', { name: 'Y m', exact: true }).inputValue());
  await material(page).selectOption({ label: 'Clear glass' });
  await place(page, 'Column', cx + 1, cy);
  await material(page).selectOption({ label: 'Marble' });
  await expect(material(page)).toHaveValue('marble');

  const walls = page.locator('[data-wall]');
  await expect(walls).toHaveCount(4);
  await walls.nth(0).click();
  await page.waitForTimeout(300);
  await expect(page.getByRole('button', { name: 'Use this finish on all walls' })).toBeVisible();
  await material(page).selectOption({ label: 'Brick' });
  await walls.nth(1).click();
  await material(page).selectOption({ label: 'Clear glass' });
  await page.getByLabel('Colour').fill('#9fd3e0');
  await expect(material(page)).toHaveValue('glass');

  await page.getByRole('button', { name: 'Fit' }).click();
  await page.waitForTimeout(2000);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/materials.png' });

  // Cutaway lowers the walls so the floor and furniture show from above.
  await page.getByRole('button', { name: 'Cutaway' }).click();
  await expect(page.getByRole('button', { name: 'Cutaway' })).toHaveClass(/on/);
  await page.waitForTimeout(1500);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/materials-cutaway.png' });
  expect(errors).toEqual([]);
});
