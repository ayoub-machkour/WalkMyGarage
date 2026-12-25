import { expect, test, type Page } from '@playwright/test';

async function svgBox(page: Page) {
  const box = await page.getByRole('application', { name: '2D plan editor' }).boundingBox();
  if (!box) throw new Error('editor not visible');
  return box;
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('draws a wall with a typed length and edits a dimension', async ({ page }) => {
  await expect(page.getByText('Room 1')).toBeVisible();
  const box = await svgBox(page);
  await page.getByRole('button', { name: 'Wall', exact: true }).click();
  const start = { x: box.x + 60, y: box.y + box.height - 60 };
  await page.mouse.click(start.x, start.y);
  await page.mouse.move(start.x + 200, start.y);
  await page.keyboard.type('2.35');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.locator('.dim-label', { hasText: /^2\.35 m$/ })).toHaveCount(1);

  await page.getByRole('button', { name: 'Select' }).click();
  await page.locator('.dim-label', { hasText: /^2\.35 m$/ }).dblclick();
  const input = page.getByRole('textbox', { name: 'Length in metres' });
  await input.fill('4.15');
  await input.press('Enter');
  await expect(page.locator('.dim-label', { hasText: /^4\.15 m$/ })).toHaveCount(1);
  await page.screenshot({ path: 'test-results/editor.png' });
});

test('autosaves to browser storage', async ({ page }) => {
  await page.getByRole('button', { name: 'Wall', exact: true }).click();
  const box = await svgBox(page);
  await page.mouse.click(box.x + 50, box.y + 50);
  await page.mouse.click(box.x + 250, box.y + 50);
  const savedWalls = () =>
    page.evaluate(() => {
      const raw = localStorage.getItem('walkmygarage.plan.v1');
      return raw ? Object.keys(JSON.parse(raw).plan.walls).length : 0;
    });
  // The wall must exist in 2D before storage can hold it.
  await expect(page.locator('[data-wall]')).toHaveCount(8);
  // Saving is debounced; headless WebGL renders on the CPU and can delay timers.
  await expect.poll(savedWalls, { timeout: 15_000 }).toBe(8);
  await page.reload();
  expect(await savedWalls()).toBe(8);
});
