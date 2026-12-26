import { expect, test, type Page } from '@playwright/test';

const storyId = 'components-grid--row-click';

async function open(page: Page, args = ''): Promise<void> {
  await page.goto(`/iframe.html?id=${storyId}&viewMode=story${args}`);
  await page.locator('[role=gridcell]').first().waitFor();
}

const row = (page: Page) => page.locator('[role=row][data-row-index="2"]');
const text = (page: Page) => row(page).getByText('Customer 3', { exact: true });
const cursor = (page: Page) =>
  row(page).evaluate((el) => getComputedStyle(el).cursor);

test.describe('row click', () => {
  test("a click on a row's text activates it", async ({ page }) => {
    await open(page);
    await text(page).click();
    await expect(page.getByTestId('activated')).toHaveText(
      'Activated: 1 (row 2)',
    );
    await expect(page.getByTestId('selected')).toHaveText('Selected: 0');
    expect(await cursor(page)).toBe('pointer');
  });

  test('a double-click activates once', async ({ page }) => {
    await open(page);
    await text(page).dblclick();
    await expect(page.getByTestId('activated')).toHaveText(
      'Activated: 1 (row 2)',
    );
  });

  test('selecting text does not activate', async ({ page }) => {
    await open(page);
    const box = await text(page).boundingBox();
    if (!box) throw new Error('The customer text is not visible.');
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + 1, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 1, y, { steps: 5 });
    await page.mouse.up();
    expect(await page.evaluate(() => getSelection()?.toString())).not.toBe('');
    await expect(page.getByTestId('activated')).toHaveText('Activated: 0');
  });

  test('select mode selects', async ({ page }) => {
    await open(page, '&args=rowClick:select');
    await text(page).click();
    await expect(page.getByTestId('selected')).toHaveText('Selected: 1');
    await expect(page.getByTestId('activated')).toHaveText('Activated: 0');
    expect(await cursor(page)).not.toBe('pointer');
  });
});
