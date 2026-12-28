import { expect, test } from '@playwright/test';

test('photo textures are served and the app draws them without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const loaded: string[] = [];
  page.on('response', (r) => r.url().includes('/textures/') && loaded.push(`${r.status()} ${r.url().split('/textures/')[1]}`));
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  for (const id of ['slate', 'terrazzo-rose', 'terrazzo-dark', 'bark', 'metal-gold', 'steel-brushed', 'stone-bricks', 'tiles-white', 'ash-floor', 'oak-veneer']) {
    for (const file of ['color', 'normal', 'roughness']) {
      const res = await page.request.get(`/textures/${id}/${file}.jpg`);
      expect(res.status(), `${id}/${file}`).toBe(200);
      expect(res.headers()['content-type']).toContain('image');
    }
  }
  expect(errors).toEqual([]);
});
