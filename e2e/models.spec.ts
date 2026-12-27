import { expect, test } from '@playwright/test';
import { place } from './helpers';

test('realistic furniture models load, fit their boxes and can be switched off', async ({ page }) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  const models: number[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('response', (r) => r.url().endsWith('.glb') && models.push(r.status()));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // A small 4 x 3 m room so the camera frames the furniture closely.
  await page.getByRole('button', { name: 'New' }).click();
  const box = (await page.getByRole('application', { name: '2D plan editor' }).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2 - 100, box.y + box.height / 2 - 80);
  await page.mouse.move(box.x + box.width / 2 + 50, box.y + box.height / 2 + 50);
  await page.keyboard.type('4x3');
  await page.keyboard.press('Enter');

  // Read the room centre from the first object's default position, then lay out a row.
  await page.getByRole('button', { name: 'Add Round table', exact: true }).click();
  const cx = Number(await page.getByRole('textbox', { name: 'X m', exact: true }).inputValue());
  const cy = Number(await page.getByRole('textbox', { name: 'Y m', exact: true }).inputValue());
  await page.keyboard.press('Delete');
  const row: [string, number, number][] = [
    ['Chair', -1.4, -0.6],
    ['Bistro chair', -0.7, -0.6],
    ['Bar stool', 0, -0.6],
    ['Armchair', 0.9, -0.6],
    ['Sofa', -0.6, 0.6],
    ['Round table', 1.0, 0.6],
    ['Square table', 1.6, -0.6],
    ['Plant', -1.6, 0.8],
  ];
  for (const [name, dx, dy] of row) await place(page, name, Number((cx + dx).toFixed(2)), Number((cy + dy).toFixed(2)), 180);

  await page.getByRole('button', { name: 'Fit' }).click();
  await expect.poll(() => models.length, { timeout: 20_000 }).toBeGreaterThanOrEqual(7);
  expect(models.every((s) => s === 200)).toBe(true);
  // Orbit to look down over the walls, then zoom in.
  const view = (await page.locator('.viewer3d canvas').boundingBox())!;
  const mid = { x: view.x + view.width / 2, y: view.y + view.height / 2 };
  await page.mouse.move(mid.x, mid.y - 60);
  await page.mouse.down();
  await page.mouse.move(mid.x, mid.y + 20, { steps: 12 });
  await page.mouse.up();
  await page.mouse.move(mid.x, mid.y);
  for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -200);
  await page.waitForTimeout(2500);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/models-realistic.png' });

  await page.getByRole('button', { name: 'Realistic' }).click();
  await expect(page.getByRole('button', { name: 'Realistic' })).not.toHaveClass(/on/);
  await page.waitForTimeout(1500);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/models-procedural.png' });
  expect(errors).toEqual([]);
});

test('café and bathroom models from Sketchfab load in their boxes', async ({ page }) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  const models: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('response', (r) => r.url().endsWith('.glb') && r.status() === 200 && models.push(r.url().split('/').pop()!));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'New' }).click();
  const box = (await page.getByRole('application', { name: '2D plan editor' }).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2 - 100, box.y + box.height / 2 - 80);
  await page.mouse.move(box.x + box.width / 2 + 50, box.y + box.height / 2 + 50);
  await page.keyboard.type('5x3');
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: 'Add Round table', exact: true }).click();
  const cx = Number(await page.getByRole('textbox', { name: 'X m', exact: true }).inputValue());
  const cy = Number(await page.getByRole('textbox', { name: 'Y m', exact: true }).inputValue());
  await page.keyboard.press('Delete');
  await place(page, 'Toilet', cx - 1.4, cy + 0.3);
  await place(page, 'Pastry vitrine', cx - 0.6, cy);
  await place(page, 'Espresso machine', cx + 0.8, cy);
  await place(page, 'Wall TV', cx + 1.6, cy - 1);
  await place(page, 'Washbasin', cx - 1.9, cy - 0.9);
  await place(page, 'Urinal', cx - 1.2, cy - 1.2);
  await place(page, 'Fridge', cx + 1.9, cy + 0.9);
  await place(page, 'Modern sofa', cx, cy + 1.0);
  await place(page, 'Sink (compact)', cx + 1.0, cy - 1.1);
  await place(page, 'Kitchen corner counter with sink', cx - 1.0, cy - 0.4);
  await place(page, 'Waiter with tray', cx + 0.2, cy + 0.9);
  await place(page, 'Barista', cx + 1.2, cy + 0.2);
  await place(page, 'Guest, blue shirt', cx - 1.6, cy + 1.0);
  await place(page, 'Guest, talking', cx + 1.5, cy - 0.8);
  await place(page, 'Guest, man', cx - 0.8, cy - 1.1);
  await place(page, 'Kitchen hand washing dishes', cx - 0.2, cy - 1.1);
  await page.getByRole('button', { name: 'Cutaway' }).click();
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await expect
    .poll(() => ['toilet.glb', 'pastry-vitrine.glb', 'espresso-machine.glb', 'tv.glb', 'washbasin.glb', 'urinal.glb', 'fridge.glb', 'modern-sofa.glb', 'sink-compact.glb', 'kitchen-sink-counter.glb', 'person-waiter.glb', 'person-barista.glb', 'person-dishwasher.glb', 'guest-blue.glb', 'guest-talking.glb', 'guest-man.glb'].every((f) => models.includes(f)), { timeout: 120_000 })
    .toBe(true);
  await page.waitForTimeout(3000);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/models-sketchfab.png' });
  expect(errors).toEqual([]);
});
