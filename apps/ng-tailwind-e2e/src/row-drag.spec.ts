import { expect, test, type Locator, type Page } from '@playwright/test';

const storyId = 'components-grid--reorderable';

async function open(page: Page): Promise<void> {
  await page.goto(`/iframe.html?id=${storyId}&viewMode=story`);
  await page.locator('[role=gridcell]').first().waitFor();
}

const rowAt = (page: Page, index: number) =>
  page.locator(`[role=row][data-row-index="${index}"]`);
const rowOf = (page: Page, id: number) =>
  page
    .locator('[role=row][data-row-index]')
    .filter({ has: page.getByText(`Item ${id}`, { exact: true }) });
const handleOf = (page: Page, id: number) =>
  rowOf(page, id).locator('.rnf-grid-drag-cell');
const moves = (page: Page) => page.getByTestId('moves');
const indicator = (page: Page) => page.locator('.rnf-grid-drop');
const viewport = (page: Page) => page.locator('.rnf-grid-viewport');
const scrollTop = (page: Page) => viewport(page).evaluate((el) => el.scrollTop);

async function boxOf(locator: Locator) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  if (!box) throw new Error('not rendered');
  return box;
}

async function centre(locator: Locator) {
  const box = await boxOf(locator);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Presses on `from`, moves to `to` in steps and keeps the button down. */
async function hold(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
}

/** The index of the row under a point, or -1. */
const indexUnder = (page: Page, point: { x: number; y: number }) =>
  page.evaluate(({ x, y }) => {
    const row = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>('[data-row-index]');
    return row ? Number(row.dataset['rowIndex']) : -1;
  }, point);

async function expectButtonsDisabled(page: Page): Promise<void> {
  await expect(page.getByRole('button', { name: 'Move up' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Move down' })).toBeDisabled();
}

async function scrollToRow(page: Page, index: number): Promise<void> {
  const height = (await boxOf(page.locator('.rnf-grid-header'))).height;
  await expect
    .poll(async () => {
      await viewport(page).evaluate(
        (el, top) => (el.scrollTop = top),
        (index - 2) * height,
      );
      return rowAt(page, index).count();
    })
    .toBe(1);
}

/** Leaves the edge, waits for the scroll to stop, then drops on the row under the pointer. */
async function dropInMiddle(page: Page, id: number): Promise<void> {
  const view = await boxOf(viewport(page));
  const middle = { x: view.x + 12, y: view.y + view.height / 2 };
  await page.mouse.move(middle.x, middle.y, { steps: 4 });
  let last = -1;
  await expect
    .poll(async () => {
      const previous = last;
      last = await scrollTop(page);
      return last === previous;
    })
    .toBe(true);
  await expect.poll(() => indexUnder(page, middle)).toBeGreaterThan(-1);
  const row = await centre(rowAt(page, await indexUnder(page, middle)));
  const point = { x: middle.x, y: row.y };
  await page.mouse.move(point.x, point.y);
  const index = await indexUnder(page, point);
  await page.mouse.up();
  await expect(moves(page)).toHaveText('Moves: 1');
  await expect(rowAt(page, index)).toContainText(`Item ${id}`);
}

test.describe('row drag', () => {
  test('drags a row within the viewport', async ({ page }) => {
    await open(page);
    await hold(
      page,
      await centre(handleOf(page, 3)),
      await centre(rowOf(page, 7)),
    );
    await page.mouse.up();
    await expect(moves(page)).toHaveText('Moves: 1');
    await expect(rowAt(page, 6)).toContainText('Item 3');
    await expectButtonsDisabled(page);
    await expect
      .poll(() => page.evaluate(() => getSelection()?.toString()))
      .toBe('');
  });

  test('a mouse drag outside the handle moves nothing', async ({ page }) => {
    await open(page);
    const text = (id: number) => rowOf(page, id).getByText(`Item ${id}`);
    await hold(page, await centre(text(3)), await centre(text(7)));
    await expect(indicator(page)).toHaveCount(0);
    await page.mouse.up();
    await expect(moves(page)).toHaveText('Moves: 0');
  });

  test('drags to a position reached by scrolling', async ({ page }) => {
    test.setTimeout(60_000);
    await open(page);
    const view = await boxOf(viewport(page));
    const from = await centre(handleOf(page, 3));
    await hold(page, from, { x: from.x, y: view.y + view.height - 10 });
    await expect
      .poll(
        () =>
          page.evaluate(() =>
            Math.max(
              ...Array.from(
                document.querySelectorAll<HTMLElement>('[data-row-index]'),
                (row) => Number(row.dataset['rowIndex']),
              ),
            ),
          ),
        { timeout: 20_000 },
      )
      .toBeGreaterThan(120);
    await dropInMiddle(page, 3);
  });

  test('scrolls up at the upper edge', async ({ page }) => {
    test.setTimeout(60_000);
    await open(page);
    await scrollToRow(page, 60);
    const head = await boxOf(page.locator('.rnf-grid-header'));
    const from = await centre(handleOf(page, 61));
    const edge = { x: from.x, y: head.y + head.height + 8 };
    await hold(page, from, edge);
    await expect
      .poll(() => indexUnder(page, edge), { timeout: 20_000 })
      .toBeLessThanOrEqual(40);
    await dropInMiddle(page, 61);
  });

  test('Escape cancels', async ({ page }) => {
    await open(page);
    await hold(
      page,
      await centre(handleOf(page, 3)),
      await centre(rowOf(page, 7)),
    );
    await expect(indicator(page)).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(indicator(page)).toHaveCount(0);
    await page.mouse.up();
    await expect(moves(page)).toHaveText('Moves: 0');
  });

  test('dropping in the same row does not click it', async ({ page }) => {
    await open(page);
    const from = await centre(handleOf(page, 3));
    await hold(page, from, { x: from.x + 20, y: from.y });
    await page.mouse.up();
    await expect(page.locator('rnf-grid[data-dragging]')).toHaveCount(0);
    await expect(moves(page)).toHaveText('Moves: 0');
    await expectButtonsDisabled(page);
  });

  test("a sorted list's handles do nothing", async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'ID' }).click();
    await expect(
      page.getByRole('columnheader', { name: 'ID' }),
    ).toHaveAttribute('aria-sort', 'ascending');
    await expect(handleOf(page, 3)).toHaveAttribute('data-disabled', '');
    await hold(
      page,
      await centre(handleOf(page, 3)),
      await centre(rowOf(page, 7)),
    );
    await expect(indicator(page)).toHaveCount(0);
    await page.mouse.up();
    await expect(moves(page)).toHaveText('Moves: 0');
  });

  test('the handle and the indicator show in forced colours', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page);
    const probe = (style: string, property: 'color' | 'backgroundColor') =>
      page.evaluate(
        ([css, name]) => {
          const el = document.body.appendChild(document.createElement('div'));
          el.style.cssText = css;
          const value = getComputedStyle(el)[name as 'color'];
          el.remove();
          return value;
        },
        [style, property] as const,
      );
    const text = await probe('color: CanvasText', 'color');
    await expect(handleOf(page, 3).locator('circle').first()).toHaveCSS(
      'fill',
      text,
    );
    await hold(
      page,
      await centre(handleOf(page, 3)),
      await centre(rowOf(page, 7)),
    );
    await expect(indicator(page)).toHaveCSS(
      'background-color',
      await probe('background-color: Highlight', 'backgroundColor'),
    );
    await page.mouse.up();
  });

  test.describe('touch', () => {
    test.use({ hasTouch: true });

    test('a touch drags the handle, and elsewhere scrolls', async ({
      page,
    }) => {
      await open(page);
      const cdp = await page.context().newCDPSession(page);
      const swipe = async (
        from: { x: number; y: number },
        to: { x: number; y: number },
      ) => {
        const send = (type: string, touchPoints: { x: number; y: number }[]) =>
          cdp.send('Input.dispatchTouchEvent', {
            type: type as 'touchStart',
            touchPoints,
          });
        await send('touchStart', [from]);
        for (let step = 1; step <= 8; step++) {
          await send('touchMove', [
            {
              x: from.x + ((to.x - from.x) * step) / 8,
              y: from.y + ((to.y - from.y) * step) / 8,
            },
          ]);
        }
        await send('touchEnd', []);
      };

      await swipe(
        await centre(handleOf(page, 3)),
        await centre(rowOf(page, 7)),
      );
      await expect(moves(page)).toHaveText('Moves: 1');
      await expect(rowAt(page, 6)).toContainText('Item 3');

      const from = await centre(rowOf(page, 9).getByText('Item 9'));
      await swipe(from, { x: from.x, y: from.y - 150 });
      await expect.poll(() => scrollTop(page)).toBeGreaterThan(0);
      await expect(moves(page)).toHaveText('Moves: 1');
    });
  });
});
