import { expect, test, type Locator, type Page } from '@playwright/test';

const storyId = 'components-grid--default';

async function open(page: Page): Promise<void> {
  await page.goto(`/iframe.html?id=${storyId}&viewMode=story`);
  await page.locator('[role=gridcell]').first().waitFor();
}

const headerOf = (page: Page, name: string) =>
  page.getByRole('columnheader', { name });
const handleOf = (page: Page, id: string) =>
  page.locator(`.rnf-grid-resize[data-column="${id}"]`);

async function boxOf(locator: Locator) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  if (!box) throw new Error('not rendered');
  return box;
}

const widthOf = async (locator: Locator) => (await boxOf(locator)).width;

async function expectWidth(locator: Locator, width: number): Promise<void> {
  await expect
    .poll(async () => Math.abs((await widthOf(locator)) - width))
    .toBeLessThanOrEqual(1);
}

/** A point `inset` px inside the cell's right edge, half way down. */
async function inside(cell: Locator, inset: number) {
  const box = await boxOf(cell);
  return { x: box.x + box.width - inset, y: box.y + box.height / 2 };
}

test.describe('column resize', () => {
  test('a mouse drag changes the width by the distance dragged', async ({
    page,
  }) => {
    await open(page);
    const cell = headerOf(page, 'Customer');
    await expectWidth(handleOf(page, 'customer'), 8);
    const width = await widthOf(cell);
    const from = await inside(cell, 6);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 1, from.y);
    // Within 1 px would also pass an unchanged width, so this one is closer.
    await expect
      .poll(async () => Math.abs((await widthOf(cell)) - (width + 1)))
      .toBeLessThan(0.75);
    await page.mouse.move(from.x + 60, from.y, { steps: 6 });
    await expectWidth(cell, width + 60);
    await page.mouse.up();
  });

  test.describe('touch', () => {
    test.use({ hasTouch: true, isMobile: true });

    test('the handle is wider for a finger', async ({ page }) => {
      await open(page);
      await expect
        .poll(() =>
          page.evaluate(() => matchMedia('(pointer: coarse)').matches),
        )
        .toBe(true);
      const handle = handleOf(page, 'customer');
      await expectWidth(handle, 24);
      const cell = await boxOf(headerOf(page, 'Customer'));
      await expect
        .poll(async () => {
          const box = await boxOf(handle);
          return Math.abs(box.x + box.width - (cell.x + cell.width));
        })
        .toBeLessThanOrEqual(1);
      await expect
        .poll(() =>
          handle.evaluate((el) => getComputedStyle(el, '::after').width),
        )
        .toBe('2px');
    });

    test('a touch drag from inside the handle resizes', async ({ page }) => {
      await open(page);
      const cell = headerOf(page, 'Customer');
      const width = await widthOf(cell);
      const from = await inside(cell, 16);
      const cdp = await page.context().newCDPSession(page);
      const send = (
        type: 'touchStart' | 'touchMove' | 'touchEnd',
        touchPoints: { x: number; y: number }[],
      ) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      await send('touchStart', [from]);
      for (let step = 1; step <= 6; step++) {
        await send('touchMove', [{ x: from.x + step * 10, y: from.y }]);
      }
      await send('touchEnd', []);
      await expectWidth(cell, width + 60);
    });

    for (const name of ['Customer', 'Total']) {
      test(`a tap left of the handle sorts ${name}`, async ({ page }) => {
        await open(page);
        const header = headerOf(page, name);
        const button = await boxOf(header.getByRole('button'));
        const handle = await boxOf(handleOf(page, name.toLowerCase()));
        // The button's centre, or 2 px left of the handle where that comes first. Touch
        // adjustment can move a tap right beside a narrow handle onto it.
        const x = Math.min(button.x + button.width / 2, handle.x - 2);
        expect(x).toBeGreaterThan(button.x);
        await page.touchscreen.tap(x, button.y + button.height / 2);
        await expect(header).toHaveAttribute('aria-sort', 'ascending');
      });
    }
  });
});
