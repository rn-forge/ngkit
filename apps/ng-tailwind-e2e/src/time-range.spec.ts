import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page): Promise<void> => {
  await page.goto(
    '/iframe.html?id=components-timerange--default&viewMode=story',
  );
  await page.locator('#storybook-root [role="slider"]').first().waitFor();
};
const thumb = (page: Page, name: string) =>
  page.getByRole('slider', { name, exact: true });
const field = (page: Page, name: string) =>
  page.getByRole('textbox', { name, exact: true });
const now = async (page: Page, name: string) =>
  Number(await thumb(page, name).getAttribute('aria-valuenow'));

test.describe('time range', () => {
  test('drags the end thumb', async ({ page }) => {
    await open(page);
    const before = await now(page, 'End');
    const fieldBefore = await field(page, 'End').inputValue();
    const track = (await page.locator('.rnf-time-range-track').boundingBox())!;
    const box = (await thumb(page, 'End').boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - track.width / 4, y, { steps: 5 });
    await page.mouse.up();
    expect(await now(page, 'End')).toBeLessThan(before);
    await expect(field(page, 'End')).not.toHaveValue(fieldBefore);
  });

  test('keyboard', async ({ page }) => {
    await open(page);
    await thumb(page, 'Start').focus();
    await page.keyboard.press('End');
    await expect(thumb(page, 'Start')).toHaveAttribute(
      'aria-valuenow',
      String(await now(page, 'End')),
    );
  });

  test('typing', async ({ page }) => {
    await open(page);
    await field(page, 'Start').fill('0:30');
    await page.keyboard.press('Enter');
    await expect(thumb(page, 'Start')).toHaveAttribute('aria-valuenow', '30');
  });
});
