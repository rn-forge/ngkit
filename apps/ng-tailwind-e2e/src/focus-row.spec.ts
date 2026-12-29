import { expect, test, type Page } from '@playwright/test';

const storyId = 'components-grid--focus-row';

/** A window that shows the whole story, so only the grid has a reason to scroll. */
async function open(page: Page, height = 1100): Promise<void> {
  await page.setViewportSize({ width: 1000, height });
  await page.goto(`/iframe.html?id=${storyId}&viewMode=story`);
  await page.locator('[role=gridcell]').first().waitFor();
}

const row = (page: Page, index: number) =>
  page.locator(`[role=row][data-row-index="${index}"]`);
const viewport = (page: Page) => page.locator('cdk-virtual-scroll-viewport');
const note = (page: Page) => page.getByLabel('Note');
const log = (page: Page) => page.getByTestId('log');
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });

const scrollTop = (page: Page) => viewport(page).evaluate((el) => el.scrollTop);
const scrollY = (page: Page) => page.evaluate(() => window.scrollY);
const rowHeight = (page: Page) =>
  page.locator('.rnf-grid-header').evaluate((el: HTMLElement) => {
    return el.offsetHeight;
  });

/** Whether the row lies between the header and the viewport's bottom edge, within 1px. */
const fullyVisible = (page: Page, index: number) =>
  viewport(page).evaluate((el, i) => {
    const target = el.querySelector(`[data-row-index="${i}"]`);
    const header = el.querySelector('.rnf-grid-header');
    if (!target || !header) return false;
    const box = target.getBoundingClientRect();
    const bottom = el.getBoundingClientRect().top + el.clientHeight;
    return (
      box.top >= header.getBoundingClientRect().bottom - 1 &&
      box.bottom <= bottom + 1
    );
  }, index);

const expectVisible = (page: Page, index: number) =>
  expect.poll(() => fullyVisible(page, index)).toBe(true);

/** Two frames, in which anything a click set off would have shown. */
const frames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );

test.describe('focus row', () => {
  test('brings in a row that is not rendered and leaves the focus', async ({
    page,
  }) => {
    await open(page);
    await note(page).focus();
    await expect(log(page)).toHaveText('row none, emitted 0');
    await expect(row(page, 79)).toHaveCount(0);
    await button(page, 'Go to 80').click();
    await expectVisible(page, 79);
    await expect(note(page)).toBeFocused();
    await expect(log(page)).toHaveText('row 80, emitted 1');
  });

  test('scrolls a rendered row past an edge by at most one row', async ({
    page,
  }) => {
    await open(page);
    const height = await rowHeight(page);
    const client = await viewport(page).evaluate((el) => el.clientHeight);

    const last = Math.floor(client / height) - 2;
    await row(page, last).click();
    await expect(log(page)).toHaveText(`row ${last + 1}, emitted 1`);
    await expect(row(page, last + 1)).toHaveCount(1);
    expect(await fullyVisible(page, last + 1)).toBe(false);
    await button(page, 'Next').click();
    await expectVisible(page, last + 1);
    await expect.poll(() => scrollTop(page)).toBeGreaterThan(0);
    await expect.poll(() => scrollTop(page)).toBeLessThanOrEqual(height);

    const before = 20 * height + Math.floor(height / 2);
    await viewport(page).evaluate((el, top) => (el.scrollTop = top), before);
    const first = 21;
    await expectVisible(page, first);
    await row(page, first).click();
    await expect(log(page)).toHaveText(`row ${first + 1}, emitted 3`);
    expect(await fullyVisible(page, first - 1)).toBe(false);
    await button(page, 'Previous').click();
    await expectVisible(page, first - 1);
    await expect.poll(() => scrollTop(page)).toBeLessThan(before);
    await expect
      .poll(() => scrollTop(page))
      .toBeGreaterThanOrEqual(before - height);

    const between = await scrollTop(page);
    await button(page, 'Next').click();
    await expect(log(page)).toHaveText(`row ${first + 1}, emitted 5`);
    await frames(page);
    await expect.poll(() => scrollTop(page)).toBe(between);
  });

  test('does not scroll the page, and ignores a row that is not loaded', async ({
    page,
  }) => {
    await open(page, 400);
    await expect.poll(() => scrollY(page)).toBe(0);
    await button(page, 'Go to 80').click();
    await expectVisible(page, 79);
    await expect.poll(() => scrollY(page)).toBe(0);
    const top = await scrollTop(page);
    await button(page, 'Go to 5000').click();
    await frames(page);
    await expect(log(page)).toHaveText('row 80, emitted 1');
    await expect.poll(() => scrollTop(page)).toBe(top);
    await expect.poll(() => scrollY(page)).toBe(0);
  });

  test('follows Next into the following page', async ({ page }) => {
    await open(page);
    await button(page, 'Go to 80').click();
    await expect(log(page)).toHaveText('row 80, emitted 1');
    for (let step = 1; step <= 20; step++) {
      await button(page, 'Next').click();
      await expect(log(page)).toHaveText(
        `row ${80 + step}, emitted ${1 + step}`,
      );
    }
    await expectVisible(page, 99);
  });

  test('gives the grid the focus of a row the scroll removes', async ({
    page,
  }) => {
    await open(page);
    await row(page, 2).click();
    await expect(row(page, 2)).toBeFocused();
    // As from code: a pointer press outside the grid would count as leaving it.
    await button(page, 'Go to 80').dispatchEvent('click');
    await expectVisible(page, 79);
    await expect(row(page, 2)).toHaveCount(0);
    await expect(page.locator('[role=grid]')).toBeFocused();
  });

  test('moves the DOM focus to the row on Close', async ({ page }) => {
    await open(page);
    await note(page).focus();
    await button(page, 'Go to 80').click();
    await expectVisible(page, 79);
    await button(page, 'Close').click();
    await expect(row(page, 79)).toBeFocused();

    await note(page).focus();
    await viewport(page).evaluate((el) => (el.scrollTop = 0));
    await expect(row(page, 79)).toHaveCount(0);
    await button(page, 'Close').click();
    await expect(row(page, 79)).toBeFocused();
    await expectVisible(page, 79);
    await page.keyboard.press('ArrowDown');
    await expect(row(page, 80)).toBeFocused();
  });
});
