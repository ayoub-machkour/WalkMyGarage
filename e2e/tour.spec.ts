import { expect, test } from '@playwright/test';

test('the automatic tour plays by itself with presentation controls', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await page.getByRole('button', { name: 'New' }).click();
  await expect(page.getByRole('button', { name: 'Tour', exact: true })).toBeDisabled(); // nothing to show yet
  const box = (await page.getByRole('application', { name: '2D plan editor' }).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2 - 100, box.y + box.height / 2 - 80);
  await page.mouse.move(box.x + box.width / 2 + 50, box.y + box.height / 2 + 50);
  await page.keyboard.type('6x5');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-wall]')).toHaveCount(4);

  await page.getByRole('button', { name: 'Tour', exact: true }).click();
  const controls = page.getByRole('group', { name: 'Tour controls' });
  await expect(controls).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Room 1' })).toBeVisible();
  await expect(page.locator('[data-walker]')).toHaveCount(1);

  // It plays on its own: the clock runs, and pausing stops it.
  const clock = controls.locator('.tour-time');
  await expect.poll(async () => (await clock.textContent())!.startsWith('0:00')).toBe(false);
  await controls.getByRole('button', { name: 'Pause' }).click();
  const paused = await clock.textContent();
  await page.waitForTimeout(1500);
  expect(await clock.textContent()).toBe(paused);

  // Fast forward to the end: it stops there and offers to play again.
  await controls.getByRole('combobox', { name: 'Tour speed' }).selectOption('4');
  await controls.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(controls.getByRole('button', { name: 'Play again' })).toBeVisible({ timeout: 120_000 });
  await page.waitForTimeout(500);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/tour.png' });
  await controls.getByRole('button', { name: 'Play again' }).click();
  await expect(controls.getByRole('button', { name: 'Pause' })).toBeVisible();

  // Escape leaves the tour and the camera glides back out.
  await page.keyboard.press('Escape');
  await expect(controls).toHaveCount(0);
  await expect(page.locator('[data-walker]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Tour', exact: true })).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});
