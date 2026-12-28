import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page, id: string): Promise<void> => {
  await page.goto(`/iframe.html?id=${id}&viewMode=story`);
  await page.locator('[data-test=open]').waitFor();
};
const dialog = (page: Page) => page.locator('[role=dialog]');

/** Two clicks 100 ms apart: `dblclick()` is so fast that the modal misses the second press. */
const doubleClickOpener = async (page: Page): Promise<void> => {
  const box = (await page.locator('[data-test=open]').boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.click(x, y);
  await page.waitForTimeout(100);
  await page.mouse.click(x, y);
};

test.describe('modal', () => {
  test('a double-click on the opener leaves the drawer open', async ({
    page,
  }) => {
    await open(page, 'components-modal--drawer');
    await doubleClickOpener(page);
    // The assertion is that nothing happens, so there is no event to wait for.
    await page.waitForTimeout(300);
    await expect(dialog(page)).toHaveCount(1);
    await expect(dialog(page)).toBeVisible();
    await page.waitForTimeout(400);
    await page.mouse.click(10, 300);
    await expect(dialog(page)).toHaveCount(0);
  });

  test('a double-click on the opener leaves the command palette open', async ({
    page,
  }) => {
    await open(page, 'components-commandpalette--default');
    await doubleClickOpener(page);
    await page.waitForTimeout(300);
    await expect(dialog(page)).toHaveCount(1);
    await expect(dialog(page)).toBeVisible();
  });
});
