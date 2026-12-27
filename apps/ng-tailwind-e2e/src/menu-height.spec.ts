import { expect, test, type Locator, type Page } from '@playwright/test';

const open = async (page: Page, args = ''): Promise<void> => {
  await page.goto(
    `/iframe.html?id=components-menu--long-menu&viewMode=story&args=${args}`,
  );
  await page.locator('#storybook-root *').first().waitFor();
};
const trigger = (page: Page) =>
  page.getByRole('button', { name: 'Queue', exact: true });
const panel = (page: Page, name = 'Queue') =>
  page.getByRole('menu', { name, exact: true });
const menuitem = (page: Page, name: string) =>
  page.getByRole('menuitem', { name, exact: true });
const picked = (page: Page) => page.getByTestId('picked');

const box = async (locator: Locator) => {
  const value = await locator.boundingBox();
  if (!value) throw new Error('no box');
  return value;
};

/** Polls until the panel is 8px inside the viewport's top and bottom and off the trigger. */
const expectInside = async (page: Page, menu: Locator): Promise<void> => {
  await expect(async () => {
    const m = await box(menu);
    const t = await box(trigger(page));
    const height = page.viewportSize()?.height ?? 0;
    expect(m.y).toBeGreaterThanOrEqual(7.5);
    expect(m.y + m.height).toBeLessThanOrEqual(height - 7.5);
    const overlaps =
      m.x < t.x + t.width &&
      t.x < m.x + m.width &&
      m.y < t.y + t.height - 0.5 &&
      t.y < m.y + m.height - 0.5;
    expect(overlaps).toBe(false);
  }).toPass();
};

/** Polls until the item's box is inside the panel's. */
const expectInPanel = async (item: Locator, menu: Locator): Promise<void> => {
  await expect(async () => {
    const i = await box(item);
    const m = await box(menu);
    expect(i.y).toBeGreaterThanOrEqual(m.y - 0.5);
    expect(i.y + i.height).toBeLessThanOrEqual(m.y + m.height + 0.5);
  }).toPass();
};

test.describe('menu height', () => {
  test('stays inside a low window', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 400 });
    for (const top of [0, 180, 360]) {
      await open(page, `top:${top}`);
      await trigger(page).click();
      await expectInside(page, panel(page));
      await menuitem(page, 'Track 60').click();
      await expect(picked(page)).toHaveText('Track 60');
    }
  });

  test('is at most the token high', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, 'top:0');
    await trigger(page).click();
    await expect.poll(async () => (await box(panel(page))).height).toBe(384);
    await page.keyboard.press('Escape');
    await expect(panel(page)).toHaveCount(0);
    await page.evaluate(() =>
      document.documentElement.style.setProperty(
        '--rnf-menu-max-height',
        '10rem',
      ),
    );
    await trigger(page).click();
    await expect.poll(async () => (await box(panel(page))).height).toBe(160);
  });

  test('a menu that fits is as before', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await open(page, 'count:4');
    await trigger(page).click();
    await expect(async () => {
      const m = await box(panel(page));
      const t = await box(trigger(page));
      expect(Math.abs(m.y - (t.y + t.height))).toBeLessThan(0.5);
    }).toPass();
    await expect
      .poll(() =>
        panel(page).evaluate((el) => el.scrollHeight - el.clientHeight),
      )
      .toBe(0);
  });

  test('the keys scroll the focused item into view', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 400 });
    await open(page);
    await trigger(page).focus();
    await page.keyboard.press('Enter');
    await expect(menuitem(page, 'Track 1')).toBeFocused();
    const moves: [string, string][] = [
      ['End', 'Track 60'],
      ['Home', 'Track 1'],
      ['ArrowUp', 'Track 60'],
      ['ArrowDown', 'Track 1'],
      ['z', 'Zebra'],
    ];
    for (const [key, name] of moves) {
      await page.keyboard.press(key);
      await expect(menuitem(page, name)).toBeFocused();
      await expectInPanel(menuitem(page, name), panel(page));
    }
  });

  test('the end of the menu does not scroll the page', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 400 });
    await open(page);
    await trigger(page).click();
    await panel(page).hover();
    await page.mouse.wheel(0, 5000);
    // Either the menu reached its end or the wheel went to the page.
    await expect
      .poll(() =>
        panel(page).evaluate(
          (el) =>
            window.scrollY > 0 ||
            (el.scrollTop > 0 &&
              el.scrollTop + el.clientHeight >= el.scrollHeight - 1),
        ),
      )
      .toBe(true);
    await page.mouse.wheel(0, 5000);
    // A wheel that is contained changes nothing to poll for, so give it time to land.
    await page.waitForTimeout(300);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('a submenu is bounded and beside its item', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 400 });
    await open(page, 'top:0');
    await trigger(page).focus();
    await page.keyboard.press('Enter');
    await expect(menuitem(page, 'Track 1')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(menuitem(page, 'Track 2')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    const submenu = panel(page, 'Track 2 actions');
    await expect(async () => {
      const sub = await box(submenu);
      const first = await box(panel(page));
      expect(sub.y).toBeGreaterThanOrEqual(0);
      expect(sub.x).toBeGreaterThanOrEqual(first.x + first.width - 8);
      expect(sub.x + sub.width).toBeLessThanOrEqual(1280);
      expect(sub.y + sub.height).toBeLessThanOrEqual(400);
    }).toPass();
    await menuitem(page, 'Action 60').click();
    await expect(picked(page)).toHaveText('Action 60');
  });

  test('follows a window resize', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await open(page, 'top:180');
    await trigger(page).click();
    await expect(panel(page)).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 400 });
    await expectInside(page, panel(page));
  });
});
