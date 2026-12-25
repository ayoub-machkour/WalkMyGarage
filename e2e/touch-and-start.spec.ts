import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('two-finger pinch zooms without drawing, even with the wall tool', async ({ page }) => {
  await page.getByRole('button', { name: 'Wall', exact: true }).click();
  const walls = async () => (await page.locator('.dim-label').count());
  const before = await walls();
  const scaleBefore = await page.locator('pattern#grid-major').getAttribute('width');
  await page.evaluate(() => {
    const svg = document.querySelector('svg[aria-label="2D plan editor"]')!;
    const r = svg.getBoundingClientRect();
    const fire = (type: string, id: number, x: number, y: number) =>
      svg.dispatchEvent(
        new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: r.left + x, clientY: r.top + y, bubbles: true, isPrimary: id === 1 }),
      );
    fire('pointerdown', 1, 200, 300);
    fire('pointerdown', 2, 300, 300);
    for (let i = 1; i <= 10; i++) fire('pointermove', 2, 300 + i * 10, 300);
    fire('pointerup', 2, 400, 300);
    fire('pointerup', 1, 200, 300);
  });
  await page.waitForTimeout(200);
  expect(await walls()).toBe(before);
  const scaleAfter = await page.locator('pattern#grid-major').getAttribute('width');
  expect(Number(scaleAfter)).not.toBe(Number(scaleBefore));
});

test('New shows a start card and the room tool builds a typed 6x4 room', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'New' }).click();
  await expect(page.getByRole('dialog', { name: 'Start your plan' })).toBeVisible();
  const box = (await page.getByRole('application', { name: '2D plan editor' }).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2 - 150, box.y + box.height / 2);
  await page.mouse.move(box.x + box.width / 2 + 50, box.y + box.height / 2 + 100);
  await page.keyboard.type('6x4');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Room 1')).toBeVisible();
  await expect(page.locator('.room-area')).toHaveText('22.04 m²');
  await expect(page.getByRole('dialog', { name: 'Start your plan' })).toHaveCount(0);
});
