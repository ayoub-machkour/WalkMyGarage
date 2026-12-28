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

const material = (page: Page) => page.getByRole('combobox', { name: 'Material' }).first();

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
  await expect(page.getByRole('button', { name: 'Use this finish on all outside walls' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Use this finish on all inside walls' })).toBeVisible();
  await material(page).selectOption({ label: 'Brick' });
  await walls.nth(1).click();
  await material(page).selectOption({ label: 'Clear glass' });
  await page.getByLabel('Colour').first().fill('#9fd3e0');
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

test('a door opens inside or outside, on either hinge, and a garage door shows when selected', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await newRoom(page, '4x3');
  await page.getByRole('button', { name: 'Cutaway' }).click();

  const walls = page.locator('[data-wall]');
  await page.getByRole('button', { name: 'Door', exact: true }).click();
  await walls.nth(2).click();
  const opens = page.getByRole('radiogroup', { name: 'Opens' });
  await expect(opens.getByRole('radio', { name: 'Inside' })).toBeVisible();
  await opens.getByRole('radio', { name: 'Outside' }).click();
  await expect(opens.getByRole('radio', { name: 'Outside' })).toHaveAttribute('aria-checked', 'true');
  const hinge = page.getByRole('radiogroup', { name: 'Hinge' });
  await hinge.getByRole('radio', { name: 'Right' }).click();
  await expect(hinge.getByRole('radio', { name: 'Right' })).toHaveAttribute('aria-checked', 'true');
  const angle = page.getByRole('textbox', { name: 'Open angle °', exact: true });
  await angle.fill('70');
  await angle.press('Enter');
  await material(page).selectOption({ label: 'Frosted glass' });

  await page.getByRole('button', { name: 'Garage door', exact: true }).click();
  await walls.nth(0).click();
  await expect(page.getByText('Shutter curtain')).toBeVisible();
  await page.getByRole('button', { name: 'Fit' }).click();
  await page.waitForTimeout(2000);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/doors.png' });
  expect(errors).toEqual([]);
});

test('the block tool draws a footprint and extrudes it to a typed height', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await newRoom(page, '6x4');
  await page.getByRole('button', { name: 'Cutaway' }).click();

  await page.getByRole('button', { name: 'Block', exact: true }).click();
  const box = (await page.getByRole('application', { name: '2D plan editor' }).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2 - 40, box.y + box.height / 2 - 20);
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 20);
  await page.keyboard.type('3x0.8');
  await page.keyboard.press('Enter');

  // Like an extruded sketch: the height field is ready for typing.
  const height = page.getByRole('textbox', { name: 'Height (extrude) m', exact: true });
  await expect(height).toBeFocused();
  await page.keyboard.type('1.1');
  await page.keyboard.press('Enter');
  await expect(height).toHaveValue('1.10');
  await expect(page.getByRole('textbox', { name: 'Width m', exact: true })).toHaveValue('3.00');
  await material(page).selectOption({ label: 'Walnut' });

  await page.getByRole('button', { name: 'Fit' }).click();
  await page.waitForTimeout(2000);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/block.png' });
  expect(errors).toEqual([]);
});

test('Shift-click selects several walls and changes them together', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await newRoom(page, '5x4');
  const walls = page.locator('[data-wall]');
  await walls.nth(0).click();
  await walls.nth(1).click({ modifiers: ['Shift'] });
  await walls.nth(2).click({ modifiers: ['Shift'] });
  await expect(page.getByText('3 walls selected')).toBeVisible();
  const height = page.getByRole('textbox', { name: 'Height m', exact: true });
  await height.fill('2.4');
  await height.press('Enter');
  await material(page).selectOption({ label: 'Brick' });
  await walls.nth(1).click({ modifiers: ['Shift'] });
  await expect(page.getByText('2 walls selected')).toBeVisible();
  // A plain click goes back to one wall, which kept the shared changes.
  await walls.nth(1).click();
  await expect(page.getByRole('textbox', { name: 'Height m', exact: true })).toHaveValue('2.40');
  await expect(material(page)).toHaveValue('brick');
});
