import type { Page } from '@playwright/test';

/** Add an object from the library and put it at an exact plan position with the panel fields. */
export async function place(page: Page, name: string, x: number, y: number, rotation = 0) {
  await page.getByRole('button', { name: `Add ${name}`, exact: true }).click();
  for (const [label, value] of [['X m', x], ['Y m', y], ['Rotation °', rotation]] as const) {
    const field = page.getByRole('textbox', { name: label, exact: true });
    await field.fill(String(value));
    await field.press('Enter');
  }
}
