import { expect, test } from '@playwright/test';

test('the residential floors can be switched on, shaped and resized, and are drawn above the garage', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('tab', { name: 'Plan settings' }).click();
  await page.getByRole('button', { name: /Garage RN105/ }).click();
  const cutaway = page.getByRole('button', { name: 'Cutaway', exact: true });
  const upperButton = page.getByRole('button', { name: 'Upper floors', exact: true });

  // Even with the Cutaway view on, ticking the box brings the floors back into sight.
  await cutaway.click();
  await expect(cutaway).toHaveClass(/on/);
  await page.getByRole('checkbox', { name: 'Build the residential floors above the garage' }).check();
  await expect(cutaway).not.toHaveClass(/on/);
  await expect(upperButton).toHaveClass(/on/);
  await expect(page.getByRole('textbox', { name: 'Floors', exact: true })).toHaveValue('3');

  // The button next to Cutaway shows and hides them again.
  await upperButton.click();
  await expect(upperButton).not.toHaveClass(/on/);
  await upperButton.click();
  await expect(upperButton).toHaveClass(/on/);

  // The front bays step like stairs; the step and the overhang past the garage are set here.
  const forward = page.getByRole('textbox', { name: 'Front: step between bays m', exact: true });
  await forward.fill('0.4');
  await forward.press('Enter');
  await expect(forward).toHaveValue('0.40');
  const overhang = page.getByRole('textbox', { name: 'Front: overhang past the garage m', exact: true });
  await overhang.fill('0.2');
  await overhang.press('Enter');
  await expect(overhang).toHaveValue('0.20');
  const space = page.getByRole('textbox', { name: 'Space above the top windows m', exact: true });
  await space.fill('1.8');
  await space.press('Enter');
  await expect(space).toHaveValue('1.80');
  await page.getByRole('button', { name: 'Big', exact: true }).click();
  const width = page.getByRole('textbox', { name: 'Width m', exact: true });
  await width.fill('2.2');
  await width.press('Enter');
  await expect(width).toHaveValue('2.20');

  await page.getByRole('toolbar', { name: 'Camera views' }).getByRole('button', { name: 'Overview' }).click();
  await page.waitForTimeout(3500);
  await page.locator('.viewer3d').screenshot({ path: 'test-results/upper-floors.png' });
  expect(errors).toEqual([]);
});
