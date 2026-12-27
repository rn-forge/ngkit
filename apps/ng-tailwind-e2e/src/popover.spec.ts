import { expect, test, type Locator, type Page } from '@playwright/test';

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const panelOf = (page: Page) => page.locator('rnf-popover');
const triggerOf = (page: Page, name = 'Filters') =>
  page.getByRole('button', { name, exact: true });
const nameOf = (page: Page) =>
  panelOf(page).getByRole('textbox', { name: 'Name' });

async function go(
  page: Page,
  width: number,
  height: number,
  args = '',
  story = 'form',
): Promise<void> {
  await page.setViewportSize({ width, height });
  const query = args ? `&args=${args}` : '';
  await page.goto(
    `/iframe.html?id=components-popover--${story}&viewMode=story${query}`,
  );
}

async function open(
  page: Page,
  width: number,
  height: number,
  args = '',
): Promise<void> {
  await go(page, width, height, args);
  await triggerOf(page).click();
  await expect(nameOf(page)).toBeFocused();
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

async function expectClosedToTrigger(page: Page): Promise<void> {
  await expect(panelOf(page)).toHaveCount(0);
  await expect(triggerOf(page)).toBeFocused();
}

test.describe('popover', () => {
  test('opens from the keyboard and leaves by Tab at both ends', async ({
    page,
  }) => {
    await go(page, 1280, 720);
    await triggerOf(page).focus();
    await page.keyboard.press('Enter');
    await expect(nameOf(page)).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expectClosedToTrigger(page);
    await page.keyboard.press('Space');
    await expect(nameOf(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(
      panelOf(page).getByRole('combobox', { name: 'Genre' }),
    ).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(triggerOf(page, 'More')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(triggerOf(page, 'Apply')).toBeFocused();
    await page.keyboard.press('Tab');
    await expectClosedToTrigger(page);
  });

  for (const [width, height, args] of [
    [1280, 720, 'justify:flex-start'],
    [1280, 720, 'justify:flex-end'],
    [1280, 720, 'top:560'],
    [1280, 400, 'top:160'],
    [320, 640, ''],
  ] as const) {
    test(`stays inside the viewport near each edge (${width}x${height} ${args})`, async ({
      page,
    }) => {
      await open(page, width, height, args);
      await expectInside(page);
      await expect
        .poll(async () => {
          const panel = await box(panelOf(page));
          const trigger = await box(triggerOf(page));
          return (
            right(panel) <= trigger.x ||
            right(trigger) <= panel.x ||
            bottom(panel) <= trigger.y ||
            bottom(trigger) <= panel.y
          );
        })
        .toBe(true);
    });
  }

  test('a long list scrolls inside it', async ({ page }) => {
    await go(page, 1280, 400, '', 'long-list');
    await triggerOf(page, 'Tags').click();
    await expectInside(page);
    await expect
      .poll(() =>
        panelOf(page).evaluate((el) => el.scrollHeight - el.clientHeight),
      )
      .toBeGreaterThan(0);
    const last = panelOf(page).getByRole('checkbox').last();
    await last.click();
    await expect(last).toBeChecked();
  });

  test('follows a window resize', async ({ page }) => {
    await open(page, 1280, 720, 'justify:flex-end');
    await page.setViewportSize({ width: 700, height: 400 });
    await expectInside(page);
  });

  test('a nested menu works and Escape closes the innermost', async ({
    page,
  }) => {
    await open(page, 1280, 720);
    const menu = page.getByRole('menu', { name: 'More' });
    await triggerOf(page, 'More').click();
    await page.getByRole('menuitem', { name: 'Save filter' }).click();
    await expect(menu).toHaveCount(0);
    await expect(panelOf(page)).toBeVisible();
    await triggerOf(page, 'More').click();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await expect(panelOf(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expectClosedToTrigger(page);
  });

  test('an autocomplete works inside it', async ({ page }) => {
    await open(page, 1280, 720);
    const genre = panelOf(page).getByRole('combobox', { name: 'Genre' });
    await genre.click();
    await genre.pressSequentially('Ro');
    await page.getByRole('option', { name: 'Rock' }).click();
    await expect(genre).toHaveValue('Rock');
    await expect(panelOf(page)).toBeVisible();
    await genre.fill('');
    await genre.pressSequentially('a');
    await expect(page.getByRole('option').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('option')).toHaveCount(0);
    await expect(panelOf(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expectClosedToTrigger(page);
  });

  test('the page stays usable', async ({ page }) => {
    await open(page, 1280, 720);
    await page.mouse.move(1000, 500);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await expect(panelOf(page)).toBeVisible();
    await triggerOf(page, 'Outside').click();
    await expect(panelOf(page)).toHaveCount(0);
    await expect(triggerOf(page, 'Outside')).toBeFocused();
    await expect(page.getByTestId('log')).toHaveText(
      'opened 1, closed 1, outside 1',
    );
  });

  test('mirrors in a right-to-left document', async ({ page }) => {
    await open(page, 1280, 720, 'dir:rtl;justify:flex-start');
    await expect
      .poll(async () =>
        Math.abs(
          right(await box(panelOf(page))) - right(await box(triggerOf(page))),
        ),
      )
      .toBeLessThanOrEqual(1);
  });
});
