import { expect, test, type Locator, type Page } from '@playwright/test';

const storyId = 'components-grid--column-manager-toolbar-end';

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const panelOf = (page: Page) => page.locator('.rnf-grid-column-manager-panel');
const listOf = (page: Page) => page.locator('.rnf-grid-column-manager-list');
const buttonOf = (page: Page) => page.getByRole('button', { name: /^Columns/ });

async function open(
  page: Page,
  width: number,
  height: number,
  args = '',
): Promise<void> {
  await page.setViewportSize({ width, height });
  const query = args ? `&args=${args}` : '';
  await page.goto(`/iframe.html?id=${storyId}&viewMode=story${query}`);
  await buttonOf(page).click();
  await panelOf(page).waitFor();
}

async function box(locator: Locator): Promise<Box> {
  const found = await locator.boundingBox();
  if (!found) throw new Error('no box');
  return found;
}

const right = (b: Box) => b.x + b.width;
const bottom = (b: Box) => b.y + b.height;

/** Polls until the panel is at least 8 px (less rounding) from all four viewport edges. */
async function expectInside(page: Page): Promise<void> {
  const size = page.viewportSize();
  if (!size) throw new Error('no viewport');
  await expect
    .poll(async () => {
      const b = await box(panelOf(page));
      return Math.min(b.x, b.y, size.width - right(b), size.height - bottom(b));
    })
    .toBeGreaterThanOrEqual(7.5);
}

/** Polls until the two values taken from the panel and the button differ by at most 1 px. */
async function expectClose(
  page: Page,
  difference: (panel: Box, button: Box) => number,
): Promise<void> {
  await expect
    .poll(async () =>
      Math.abs(difference(await box(panelOf(page)), await box(buttonOf(page)))),
    )
    .toBeLessThanOrEqual(1);
}

/** Whether `inner` lies inside `outer`, to 1 px. */
const contains = (outer: Box, inner: Box) =>
  inner.x >= outer.x - 1 &&
  inner.y >= outer.y - 1 &&
  right(inner) <= right(outer) + 1 &&
  bottom(inner) <= bottom(outer) + 1;

const below = (panel: Box, button: Box) => panel.y - bottom(button) - 4;
const above = (panel: Box, button: Box) => button.y - bottom(panel) - 4;
const lefts = (panel: Box, button: Box) => panel.x - button.x;
const rights = (panel: Box, button: Box) => right(panel) - right(button);

test.describe('column manager', () => {
  test('stays inside the viewport from the end of a toolbar', async ({
    page,
  }) => {
    for (const [width, height] of [
      [1280, 720],
      [1280, 400],
      [320, 640],
    ]) {
      await open(page, width, height);
      await expectInside(page);
      const reset = panelOf(page).getByRole('button', { name: /reset/i });
      await expect(reset).toBeVisible();
      expect(contains(await box(panelOf(page)), await box(reset))).toBe(true);
    }
  });

  test('aligns to the end when the start does not fit', async ({ page }) => {
    await open(page, 1280, 720, 'count:4');
    await expectClose(page, rights);
    await expectClose(page, below);
  });

  test('prefers below start', async ({ page }) => {
    await open(page, 1280, 720, 'count:4;justify:flex-start');
    await expectClose(page, lefts);
    await expectClose(page, below);
  });

  test('opens above when it fits only there', async ({ page }) => {
    await open(page, 1280, 720, 'count:4;top:560');
    await expectClose(page, above);
  });

  test('takes the roomier side and scrolls when it fits on neither', async ({
    page,
  }) => {
    for (const top of [60, 250]) {
      await open(page, 1280, 400, `top:${top}`);
      await expectInside(page);
      const panel = await box(panelOf(page));
      const button = await box(buttonOf(page));
      expect(
        right(panel) <= button.x ||
          right(button) <= panel.x ||
          bottom(panel) <= button.y ||
          bottom(button) <= panel.y,
      ).toBe(true);
      expect(
        await listOf(page).evaluate((el) => el.scrollHeight - el.clientHeight),
      ).toBeGreaterThan(0);
      if (top === 250) await expectClose(page, above);
    }
  });

  test('keeps its margin when neither alignment fits', async ({ page }) => {
    await open(page, 320, 640, 'count:4;justify:center');
    await expectInside(page);
  });

  test('mirrors in a right-to-left document', async ({ page }) => {
    await open(page, 1280, 720, 'count:4;dir:rtl');
    expect((await box(buttonOf(page))).x).toBeLessThan(640);
    await expectClose(page, lefts);
    await open(page, 1280, 720, 'count:4;dir:rtl;justify:flex-start');
    await expectClose(page, rights);
  });

  test('follows a window resize', async ({ page }) => {
    await open(page, 1280, 720);
    await page.setViewportSize({ width: 700, height: 400 });
    await expectInside(page);
  });

  test('focus scrolls a hidden item into view', async ({ page }) => {
    await open(page, 1280, 400);
    const button = panelOf(page).locator('[data-move=up]').last();
    await button.focus();
    expect(contains(await box(listOf(page)), await box(button))).toBe(true);
    expect(await listOf(page).evaluate((el) => el.scrollTop)).toBeGreaterThan(
      0,
    );
  });

  test('dragging reorders a scrolled list', async ({ page }) => {
    await open(page, 1280, 400);
    await listOf(page).evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    const handles = panelOf(page).locator('.rnf-grid-column-manager-handle');
    const names = panelOf(page).locator('.rnf-grid-column-manager-name');
    const count = await handles.count();
    const last = await box(handles.nth(count - 1));
    const previous = await box(handles.nth(count - 2));
    await page.mouse.move(last.x + last.width / 2, last.y + last.height / 2);
    await page.mouse.down();
    await page.mouse.move(last.x + last.width / 2, last.y - 10, { steps: 5 });
    await page.mouse.move(
      previous.x + previous.width / 2,
      previous.y + previous.height / 2 - 12,
      { steps: 15 },
    );
    await page.mouse.up();
    await expect(names.nth(count - 2)).toHaveText(`Column ${count}`);
    await expect(names.nth(count - 1)).toHaveText(`Column ${count - 1}`);
  });
});
