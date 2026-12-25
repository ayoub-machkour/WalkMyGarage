import { expect, test } from '@playwright/test';

test('fills a room with table sets and puts exactly four on a drawn patio', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await page.getByRole('button', { name: 'New' }).click();
  const box = (await page.getByRole('application', { name: '2D plan editor' }).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2 - 100, box.y + box.height / 2 - 80);
  await page.mouse.move(box.x + box.width / 2 + 50, box.y + box.height / 2 + 50);
  await page.keyboard.type('6x5');
  await page.keyboard.press('Enter');
  const walls = page.locator('[data-wall]');
  await expect(walls).toHaveCount(4);

  // Fill the room from its panel: select it by clicking its floor.
  const corners = await walls.evaluateAll((els) => {
    const r = els.map((e) => e.getBoundingClientRect());
    return {
      left: Math.min(...r.map((b) => b.left)),
      right: Math.max(...r.map((b) => b.right)),
      top: Math.min(...r.map((b) => b.top)),
      bottom: Math.max(...r.map((b) => b.bottom)),
    };
  });
  await page.mouse.click((corners.left + corners.right) / 2, (corners.top + corners.bottom) / 2);
  await page.getByRole('button', { name: 'Fill this room' }).click();
  await expect(page.locator('.canvas-notice')).toHaveText(/Added \d+ table sets\./);

  // A patio just below the room: exactly four round tables with bistro chairs.
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'Library' }).click();
  await page.getByText('Tables and chairs, automatically').click();
  const options = page.locator('.furnish-box');
  await options.getByRole('combobox', { name: 'Table set' }).selectOption('round-4');
  const count = options.getByRole('textbox', { name: 'How many (0 = fill)', exact: true });
  await count.fill('4');
  await count.press('Enter');
  await page.keyboard.press('t');
  await page.mouse.click(corners.left, corners.bottom + 15);
  await page.mouse.move(corners.left + 60, corners.bottom + 60);
  await page.keyboard.type('11x3');
  await page.keyboard.press('Enter');
  await expect(page.locator('.canvas-notice')).toHaveText('Added 4 table sets.');

  // TV view: seats turn green or red once a screen is placed.
  await page.getByRole('button', { name: 'TV view' }).click();
  await expect(page.getByRole('status')).toContainText('add a Wall TV');
  await expect(page.locator('[data-seat="blind"]')).not.toHaveCount(0);
  await page.getByRole('button', { name: 'Add TV on stand', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText(/TV view: \d+ of \d+ seats can watch a screen/);

  await page.getByRole('button', { name: 'Fit' }).click();
  await page.getByRole('button', { name: 'Cutaway' }).click();
  await page.getByRole('button', { name: 'Overview' }).click();
  await page.waitForTimeout(3000);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/furnish.png' });
  expect(errors).toEqual([]);
});
