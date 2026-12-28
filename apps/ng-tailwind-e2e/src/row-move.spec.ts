import { expect, test, type Page } from '@playwright/test';

const storyId = 'components-grid--reorderable';

async function open(page: Page, args = ''): Promise<void> {
  await page.goto(`/iframe.html?id=${storyId}&viewMode=story${args}`);
  await page.locator('[role=gridcell]').first().waitFor();
}

const rowAt = (page: Page, index: number) =>
  page.locator(`[role=row][data-row-index="${index}"]`);
const item = (page: Page, id: number) =>
  page.getByText(`Item ${id}`, { exact: true });
const moves = (page: Page) => page.getByTestId('moves');

/** Presses the key and waits for the `rowMove` it makes. */
async function press(page: Page, key: string, count: number): Promise<void> {
  await page.keyboard.press(key);
  await expect(moves(page)).toHaveText(`Moves: ${count}`);
}

async function scrollToRow(page: Page, index: number): Promise<void> {
  const viewport = page.locator('.rnf-grid-viewport');
  const height = await page
    .locator('.rnf-grid-header')
    .evaluate((el) => el.getBoundingClientRect().height);
  // Each scroll reaches the end of the loaded rows, so the next page is requested.
  await expect
    .poll(async () => {
      await viewport.evaluate(
        (el, top) => (el.scrollTop = top),
        (index - 2) * height,
      );
      return rowAt(page, index).count();
    })
    .toBe(1);
}

test.describe('row move', () => {
  test('Alt+Arrow moves the row and keeps its focus', async ({ page }) => {
    await open(page);
    await item(page, 3).click();
    await press(page, 'Alt+ArrowDown', 1);
    await press(page, 'Alt+ArrowDown', 2);
    await expect(rowAt(page, 4)).toContainText('Item 3');
    await expect(rowAt(page, 4)).toBeFocused();
  });

  test("a move past the viewport's edge scrolls", async ({ page }) => {
    await open(page);
    await item(page, 3).click();
    for (let i = 1; i <= 20; i++) await press(page, 'Alt+ArrowDown', i);
    const row = rowAt(page, 22);
    await expect(row).toContainText('Item 3');
    await expect(row).toBeFocused();
    await expect
      .poll(async () => {
        const box = await row.boundingBox();
        const view = await page.locator('.rnf-grid-viewport').boundingBox();
        const head = await page.locator('.rnf-grid-header').boundingBox();
        if (!box || !view || !head) return false;
        return (
          box.y >= head.y + head.height - 1 &&
          box.y + box.height <= view.y + view.height + 1
        );
      })
      .toBe(true);
  });

  test('a row of the second page moves', async ({ page }) => {
    await open(page);
    await scrollToRow(page, 119);
    await item(page, 120).click();
    await press(page, 'Alt+ArrowUp', 1);
    await expect(rowAt(page, 118)).toContainText('Item 120');
    await expect(rowAt(page, 118)).toBeFocused();
    await scrollToRow(page, 149);
    await expect(rowAt(page, 149)).toContainText('Item 150');
  });

  test('a refused move leaves the row', async ({ page }) => {
    await open(page, '&args=refuse:!true');
    await item(page, 3).click();
    await press(page, 'Alt+ArrowDown', 1);
    await expect(rowAt(page, 2)).toContainText('Item 3');
    await expect(rowAt(page, 2)).toBeFocused();
  });

  test('the buttons move the focused row', async ({ page }) => {
    await open(page);
    await item(page, 3).click();
    await page.getByRole('button', { name: 'Move down' }).click();
    await expect(rowAt(page, 3)).toContainText('Item 3');
  });
});
