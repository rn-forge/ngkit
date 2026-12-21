import { expect, test } from '@playwright/test';

const storyId = 'components-grid--default';

test.describe('grid', () => {
  test('the header stays at the top of the viewport at row 5,000 and the DOM stays small', async ({
    page,
  }) => {
    await page.goto(`/iframe.html?id=${storyId}&viewMode=story`);
    const viewport = page.locator('cdk-virtual-scroll-viewport');
    await viewport.waitFor();
    await expect(page.locator('[role=gridcell]').first()).toBeVisible();

    const rowHeight = await page
      .locator('[role=columnheader]')
      .first()
      .evaluate((el) => el.getBoundingClientRect().height);
    const target = 5000 * rowHeight;
    // Scroll in steps so each page loads before the next step.
    await expect
      .poll(
        async () => {
          await viewport.evaluate((el) => {
            el.scrollTop += el.clientHeight * 4;
          });
          await page.waitForTimeout(50);
          return viewport.evaluate((el) => el.scrollTop);
        },
        { timeout: 30_000, intervals: [50] },
      )
      .toBeGreaterThanOrEqual(target);
    await viewport.evaluate((el, top) => {
      el.scrollTop = top;
    }, target);
    await page.waitForTimeout(200);

    const tops = await page.evaluate(() => {
      const v = document.querySelector('cdk-virtual-scroll-viewport');
      const h = document.querySelector('[role=columnheader]');
      return {
        viewport: v?.getBoundingClientRect().top,
        header: h?.getBoundingClientRect().top,
      };
    });
    expect(tops.header).toBe(tops.viewport);
    expect(await page.locator('[role=row]').count()).toBeLessThan(100);
  });

  test('Tab, End and Home move row focus over the loaded rows', async ({
    page,
  }) => {
    await page.goto(`/iframe.html?id=${storyId}&viewMode=story`);
    await page.locator('[role=gridcell]').first().waitFor();
    // Header sort buttons come first in the tab order, then the grid's one stop.
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      if (
        await page
          .locator('[role=row][data-row-index="0"]')
          .evaluate((el) => el === document.activeElement)
      )
        break;
    }
    await expect(page.locator('[role=row][data-row-index="0"]')).toBeFocused();

    await page.keyboard.press('End');
    // The last loaded row is far past the rendered window; the next page may already
    // be loading, so only the jump and the DOM focus are asserted.
    await expect
      .poll(() =>
        page.evaluate(() =>
          Number(document.activeElement?.getAttribute('data-row-index') ?? -1),
        ),
      )
      .toBeGreaterThan(50);

    await page.keyboard.press('Home');
    await expect(page.locator('[role=row][data-row-index="0"]')).toBeFocused();
  });

  test('keys work from the grid element after a scroll destroys the focused row', async ({
    page,
  }) => {
    await page.goto(`/iframe.html?id=${storyId}&viewMode=story`);
    await page.locator('[role=gridcell]').first().waitFor();
    await page.locator('[role=row][data-row-index="3"]').click();
    await expect(page.locator('[role=row][data-row-index="3"]')).toBeFocused();

    await page.locator('cdk-virtual-scroll-viewport').evaluate((el) => {
      el.scrollTop = 3000;
    });
    await expect(page.locator('[role=grid]')).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[role=row][data-row-index="4"]')).toBeFocused();
  });

  test('dragging a column handle reorders the grid headers', async ({
    page,
  }) => {
    await page.goto(
      '/iframe.html?id=components-grid--column-manager&viewMode=story',
    );
    await page.locator('[role=columnheader]').first().waitFor();
    await page.getByRole('button', { name: /Columns/ }).click();
    const handles = page.locator(
      '[role=dialog] .rnf-grid-column-manager-handle',
    );
    const first = await handles.nth(0).boundingBox();
    const third = await handles.nth(2).boundingBox();
    if (!first || !third) throw new Error('no handles');
    await page.mouse.move(
      first.x + first.width / 2,
      first.y + first.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(first.x + first.width / 2, first.y + 20, {
      steps: 5,
    });
    await page.mouse.move(
      third.x + third.width / 2,
      third.y + third.height / 2 + 12,
      { steps: 15 },
    );
    await page.mouse.up();
    await expect(page.locator('[role=columnheader]')).toHaveText([
      'Name',
      'Size',
      'ID',
      'Kind',
    ]);
  });

  test('dragging a resize handle narrower stops at the minimum', async ({
    page,
  }) => {
    await page.goto(
      '/iframe.html?id=components-grid--resizable-columns&viewMode=story',
    );
    const handle = page.locator('.rnf-grid-resize').first();
    await handle.waitFor();
    const box = await handle.boundingBox();
    if (!box) throw new Error('no handle');
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 400, y, { steps: 10 });
    await page.mouse.up();
    await expect(handle).toHaveAttribute('aria-valuenow', '48');
  });

  test('the keyboard resizes a column', async ({ page }) => {
    await page.goto(
      '/iframe.html?id=components-grid--resizable-columns&viewMode=story',
    );
    const handle = page.locator('.rnf-grid-resize').nth(1);
    await handle.waitFor();
    const header = page.locator('[role=columnheader]').nth(1);
    const before = (await header.boundingBox())?.width ?? 0;
    await handle.focus();
    const now = Number(await handle.getAttribute('aria-valuenow'));
    await page.keyboard.press('ArrowRight');
    await expect(handle).toHaveAttribute('aria-valuenow', String(now + 16));
    await expect
      .poll(async () => (await header.boundingBox())?.width ?? 0)
      .toBeGreaterThan(before);
  });
});
