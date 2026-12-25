import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('a placed column shows its distances to the walls and moves to a typed distance', async ({ page }) => {
  const card = page.getByRole('button', { name: 'Add Column', exact: true });
  const from = (await card.boundingBox())!;
  const plan = (await page.getByRole('application', { name: '2D plan editor' }).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(plan.x + plan.width * 0.35, plan.y + plan.height * 0.45, { steps: 10 });
  await page.mouse.up();

  // Columns are free to move once placed.
  await expect(page.getByText('Locked (cannot be dragged)')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Locked (cannot be dragged)' })).not.toBeChecked();

  const labels = page.locator('.clearance-label');
  await expect(labels).not.toHaveCount(0);
  await labels.first().dblclick();
  const input = page.getByRole('textbox', { name: 'To wall' });
  await input.fill('1.5');
  await input.press('Enter');

  await expect(page.locator('.clearance-label', { hasText: /^1\.50 m$/ })).toHaveCount(1);
  await expect(page.getByLabel('To left wall')).toHaveValue('1.50');

  // The panel field does the same, for the opposite side.
  const right = page.getByLabel('To right wall');
  await right.fill('2');
  await right.press('Enter');
  await expect(page.locator('.clearance-label', { hasText: /^2\.00 m$/ })).toHaveCount(1);

  // Arrow keys step the value and move the object at once: 1 cm, or 10 cm with Shift.
  await right.press('ArrowUp');
  await expect(page.locator('.clearance-label', { hasText: /^2\.01 m$/ })).toHaveCount(1);
  await right.press('Shift+ArrowDown');
  await expect(right).toHaveValue('1.91');
  await expect(page.locator('.clearance-label', { hasText: /^1\.91 m$/ })).toHaveCount(1);
});
