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
});
