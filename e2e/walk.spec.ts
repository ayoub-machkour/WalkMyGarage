import { expect, test, type Page } from '@playwright/test';
import { place } from './helpers';

const walker = (page: Page) => page.locator('[data-walker]');
const where = async (page: Page) => ({ x: Number(await walker(page).getAttribute('data-x')), y: Number(await walker(page).getAttribute('data-y')) });

test('walk through the plan in first person and stop at a wall', async ({ page }) => {
  test.setTimeout(300_000);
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
  await expect(page.locator('[data-wall]')).toHaveCount(4);
  await place(page, 'Round table', 4.5, 3.5);
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Walk', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Walking' })).toBeVisible();
  await expect(walker(page)).toHaveCount(1);
  const start = await where(page);

  // Forward (north) runs into the wall, then stays put: nothing is walked through.
  await page.keyboard.down('KeyW');
  await expect.poll(async () => (await where(page)).y, { timeout: 60_000 }).toBeLessThan(start.y - 0.5);
  let last = (await where(page)).y;
  await expect
    .poll(async () => {
      await page.waitForTimeout(1500);
      const now = (await where(page)).y;
      const moved = Math.abs(now - last);
      last = now;
      return moved;
    }, { timeout: 90_000 })
    .toBeLessThan(0.005);
  await page.keyboard.up('KeyW');
  const stopped = await where(page);
  expect(stopped.y).toBeLessThan(start.y - 0.5);
  expect(stopped.x).toBeCloseTo(start.x, 1);
  await page.waitForTimeout(500);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/walk.png' });

  // Turn with the arrow keys, then leave with Escape.
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(1500);
  await page.keyboard.up('ArrowLeft');
  expect(Number(await walker(page).evaluate((el) => (el.getAttribute('transform') ?? '').match(/rotate\(([-\d.]+)/)?.[1]))).not.toBe(0);
  await page.keyboard.press('Escape');
  await expect(walker(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Walk', exact: true })).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});
