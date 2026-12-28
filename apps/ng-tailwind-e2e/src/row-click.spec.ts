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

test.describe('row click checkbox cell', () => {
  const checkCell = (page: Page) =>
    page.locator('[role=row][data-row-index="1"] .rnf-grid-check-cell');

  async function box(page: Page) {
    const found = await checkCell(page).boundingBox();
    if (!found) throw new Error('The checkbox cell is not visible.');
    return found;
  }

  test('the checkbox cell selects and does not activate', async ({ page }) => {
    await open(page);
    const { width, height } = await box(page);
    const corners = [
      { x: 2, y: 2 },
      { x: width - 2, y: 2 },
      { x: 2, y: height - 2 },
      { x: width - 2, y: height - 2 },
    ];
    for (const [i, position] of corners.entries()) {
      await checkCell(page).click({ position });
      await expect(page.getByTestId('selected')).toHaveText(
        `Selected: ${i % 2 === 0 ? 1 : 0}`,
      );
      await expect(page.getByTestId('activated')).toHaveText('Activated: 0');
    }
  });

  test('the checkbox cell fills the row and follows the tokens', async ({
    page,
  }) => {
    await open(page);
    const size = async () => {
      const { width, height } = await box(page);
      return [Math.round(width), Math.round(height)];
    };
    expect(await size()).toEqual([40, 32]);
    await page.locator('rnf-grid').evaluate((el: HTMLElement) => {
      el.style.setProperty('--rnf-grid-check-width', '44px');
      el.style.setProperty('--rnf-grid-row-height', '44px');
    });
    await expect.poll(size).toEqual([44, 44]);
  });
});

test.describe('row click focus', () => {
  const focusMode = '&args=rowClick:focus';
  // Two frames: the story has rendered, so an unchanged output is not just a stale one.
  const rendered = (page: Page) =>
    page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        ),
    );

  test('a click focuses only, and a double-click activates once', async ({
    page,
  }) => {
    await open(page, focusMode);
    await text(page).click();
    await rendered(page);
    await expect(page.getByTestId('activated')).toHaveText('Activated: 0');
    await expect(page.getByTestId('selected')).toHaveText('Selected: 0');
    await expect(row(page)).toBeFocused();
    await text(page).dblclick();
    await rendered(page);
    await expect(page.getByTestId('activated')).toHaveText(
      'Activated: 1 (row 2)',
    );
    expect(await page.evaluate(() => getSelection()?.toString())).toBe('');
  });

  test('a double-click in the checkbox cell toggles twice and does not activate', async ({
    page,
  }) => {
    await open(page, focusMode);
    await row(page)
      .locator('.rnf-grid-check-cell')
      .dblclick({ position: { x: 2, y: 2 } });
    await rendered(page);
    await expect(page.getByTestId('selected')).toHaveText('Selected: 0');
    await expect(page.getByTestId('activated')).toHaveText('Activated: 0');
  });
});

test.describe('row click output', () => {
  test('rowFocus follows clicks and arrows without activating', async ({
    page,
  }) => {
    await open(page, '&args=rowClick:focus');
    const line = (index: number) =>
      page
        .locator(`[role=row][data-row-index="${index}"]`)
        .getByText(`Customer ${index + 1}`, { exact: true });
    await line(1).click();
    await expect(page.getByTestId('focused')).toHaveText('Focused: row 1 (1)');
    await page.keyboard.press('ArrowDown');
    // Wait per key: two keys before one change detection emit only once.
    await expect(page.getByTestId('focused')).toHaveText('Focused: row 2 (2)');
    await page.keyboard.press('ArrowDown');
    await expect(page.getByTestId('focused')).toHaveText('Focused: row 3 (3)');
    await expect(page.getByTestId('activated')).toHaveText('Activated: 0');
    await line(3).dblclick();
    await expect(page.getByTestId('activated')).toHaveText(
      'Activated: 1 (row 3)',
    );
    await expect(page.getByTestId('focused')).toHaveText('Focused: row 3 (3)');
  });
});
