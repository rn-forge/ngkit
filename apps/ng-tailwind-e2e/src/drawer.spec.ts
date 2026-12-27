import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 720 } });

const dialog = (page: Page) => page.locator('[role=dialog]');
const opener = (page: Page) => page.locator('[data-test=open]');

const goto = async (page: Page, args = ''): Promise<void> => {
  await page.goto(
    `/iframe.html?id=components-modal--drawer&viewMode=story&args=${args}`,
  );
  await opener(page).waitFor();
};

/** The CDK reads the document direction once, at start, so it is set in the served page. */
const rightToLeft = async (page: Page): Promise<void> => {
  await page.route('**/iframe.html*', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace('<html', '<html dir="rtl"');
    await route.fulfill({ response, body });
  });
};

const box = (page: Page) => {
  const modal = page.locator('rnf-modal');
  return {
    x: async () => (await modal.boundingBox())?.x,
    right: async () => {
      const b = await modal.boundingBox();
      return b ? b.x + b.width : undefined;
    },
    width: async () => (await modal.boundingBox())?.width,
    height: async () => (await modal.boundingBox())?.height,
  };
};

const openBox = async (page: Page, args = '') => {
  await goto(page, args);
  await opener(page).click();
  return box(page);
};

test.describe('drawer', () => {
  test('each side in a left-to-right document', async ({ page }) => {
    let drawer = await openBox(page);
    await expect.poll(drawer.right).toBe(1280);
    await expect.poll(drawer.x).toBe(800);
    await expect.poll(drawer.width).toBe(480);
    await expect.poll(drawer.height).toBe(720);

    drawer = await openBox(page, 'side:start');
    await expect.poll(drawer.x).toBe(0);
    await expect.poll(drawer.width).toBe(480);
    await expect.poll(drawer.height).toBe(720);
  });

  test('the sides are swapped in a right-to-left document', async ({
    page,
  }) => {
    await rightToLeft(page);
    let drawer = await openBox(page);
    await expect.poll(drawer.x).toBe(0);

    drawer = await openBox(page, 'side:start');
    await expect.poll(drawer.right).toBe(1280);
  });

  test('a start drawer keeps the modal behaviour', async ({ page }) => {
    const drawer = await openBox(page, 'side:start');
    await expect.poll(drawer.x).toBe(0);
    await expect(dialog(page).locator(':focus')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await expect(opener(page)).toBeFocused();
    await opener(page).click();
    await expect(dialog(page)).toBeVisible();
    // A press within 500 ms of opening is ignored.
    await page.waitForTimeout(600);
    await page.mouse.click(1200, 300);
    await expect(dialog(page)).toHaveCount(0);
  });

  test('a confirm from a start drawer is centred', async ({ page }) => {
    await openBox(page, 'side:start;dirty:!true');
    await expect(dialog(page)).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(2);
    await expect
      .poll(async () => {
        const b = await dialog(page).nth(1).boundingBox();
        return b ? Math.abs(b.x + b.width / 2 - 640) : undefined;
      })
      .toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(1);
  });

  test('a width set on one drawer', async ({ page }) => {
    let drawer = await openBox(page, 'side:start;width:320px');
    await expect.poll(drawer.width).toBe(320);

    drawer = await openBox(page, 'side:start;width:100vw');
    await expect.poll(drawer.width).toBe(1280);
  });
});
