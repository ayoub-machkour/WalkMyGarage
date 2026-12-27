import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('arrow keys move the selected object left and right, even after using a panel checkbox', async ({ page }) => {
  const card = page.getByRole('button', { name: 'Add Column', exact: true });
  const from = (await card.boundingBox())!;
  const plan = (await page.getByRole('application', { name: '2D plan editor' }).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(plan.x + plan.width * 0.35, plan.y + plan.height * 0.45, { steps: 10 });
  await page.mouse.up();

  const left = page.getByLabel('To left wall');
  const at = async () => Number(await left.inputValue());
  const start = await at();

  await page.keyboard.press('ArrowRight');
  await expect.poll(at).toBeCloseTo(start + 0.1, 1);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(at).toBeCloseTo(start - 0.1, 1);
  await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(at).toBeCloseTo(start - 0.09, 1);

  // A checkbox keeps the focus after a click: the arrows must still move the object.
  const lock = page.getByRole('checkbox', { name: 'Locked (cannot be dragged)' });
  await lock.check();
  await lock.uncheck();
  await page.keyboard.press('ArrowRight');
  await expect.poll(at).toBeCloseTo(start + 0.01, 1);
});
