import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page): Promise<void> => {
  await page.goto('/iframe.html?id=components-slider--default&viewMode=story');
  await page.locator('#storybook-root [role="slider"]').waitFor();
};
const thumb = (page: Page) => page.getByRole('slider', { exact: true });

test.describe('slider', () => {
  test('keyboard', async ({ page }) => {
    await open(page);
    await thumb(page).focus();
    await page.keyboard.press('End');
    await expect(thumb(page)).toHaveAttribute('aria-valuenow', '225');
    await expect(thumb(page)).toHaveAttribute('aria-valuetext', '3:45 of 3:45');
  });

  test('track click', async ({ page }) => {
    await open(page);
    const track = page.locator('.rnf-slider-track');
    const box = (await track.boundingBox())!;
    await track.click({ position: { x: box.width / 4, y: box.height / 2 } });
    await expect(async () => {
      const v = Number(await thumb(page).getAttribute('aria-valuenow'));
      expect(v).toBeGreaterThanOrEqual(50);
      expect(v).toBeLessThanOrEqual(63);
    }).toPass();
  });

  test('drag', async ({ page }) => {
    await open(page);
    const before = Number(await thumb(page).getAttribute('aria-valuenow'));
    const track = (await page.locator('.rnf-slider-track').boundingBox())!;
    const box = (await thumb(page).boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + track.width / 4, y, { steps: 5 });
    await page.mouse.up();
    await expect(async () => {
      expect(
        Number(await thumb(page).getAttribute('aria-valuenow')),
      ).toBeGreaterThan(before);
    }).toPass();
  });
});
