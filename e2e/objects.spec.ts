import { expect, test } from '@playwright/test';
import { place } from './helpers';

const planItems = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem('walkmygarage.plan.v1');
    return raw ? Object.values(JSON.parse(raw).plan.items as Record<string, { type: string; rotation: number }>) : [];
  });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('drag a chair from the library, rotate it, then delete it', async ({ page }) => {
  const card = page.getByRole('button', { name: 'Add Chair' });
  const from = (await card.boundingBox())!;
  const plan = (await page.getByRole('application', { name: '2D plan editor' }).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(plan.x + 200, plan.y + 200, { steps: 8 });
  await expect(page.locator('.drag-ghost')).toHaveText('Chair');
  await page.mouse.move(plan.x + 330, plan.y + 400, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByText('Locked (cannot be dragged)')).toBeVisible();

  await page.keyboard.press('e');
  await expect.poll(async () => (await planItems(page))[0]?.rotation ?? 0, { timeout: 15_000 }).toBeCloseTo(Math.PI / 12);

  await page.keyboard.press('Delete');
  await expect.poll(async () => (await planItems(page)).length, { timeout: 15_000 }).toBe(0);
});

test('loads the garage template in 2D and 3D', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.getByRole('tab', { name: 'Plan settings' }).click();
  await page.getByRole('button', { name: /Garage RN105/ }).click();
  await expect(page.locator('.room-area')).toHaveCount(2);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/garage.png' });
});

test('stairs get steps added and removed, and any object size can be typed on the plan', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Add Stairs', exact: true }).click();

  const steps = page.getByRole('status', { name: 'Number of steps' });
  await expect(steps).toHaveText('17 steps');
  const height = page.getByRole('textbox', { name: 'Height m', exact: true });
  const before = Number(await height.inputValue());
  await page.getByRole('button', { name: '+ Step' }).click();
  await expect(steps).toHaveText('18 steps');
  expect(Number(await height.inputValue())).toBeGreaterThan(before);
  await page.getByRole('button', { name: '− Step' }).click();
  await page.getByRole('button', { name: '− Step' }).click();
  await expect(steps).toHaveText('16 steps');
  const count = page.getByRole('textbox', { name: 'Number of steps', exact: true });
  await count.fill('10');
  await count.press('Enter');
  await expect(steps).toHaveText('10 steps');

  // The object's own width is on the plan: double-click it and type a new one.
  await page.locator('[data-size="width"]').dblclick();
  const edit = page.getByRole('textbox', { name: 'Width', exact: true });
  await edit.fill('1.4');
  await edit.press('Enter');
  await expect(page.getByRole('textbox', { name: 'Width m', exact: true })).toHaveValue('1.40');
  expect(errors).toEqual([]);
});

test('Ctrl+C then Ctrl+V pastes a copy of the selected object, again and again', async ({ page }) => {
  await place(page, 'Round topiary tree (arborvitae)', 3, 3);
  await expect.poll(async () => (await planItems(page)).length, { timeout: 15_000 }).toBe(1);

  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+v');
  await expect.poll(async () => (await planItems(page)).length, { timeout: 15_000 }).toBe(2);
  await page.keyboard.press('Control+v');
  await expect.poll(async () => (await planItems(page)).length, { timeout: 15_000 }).toBe(3);
  expect((await planItems(page)).every((i) => i.type === 'topiary')).toBe(true);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/topiary-paste.png' });
});
