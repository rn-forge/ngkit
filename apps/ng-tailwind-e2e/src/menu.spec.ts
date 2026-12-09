import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page, id: string): Promise<void> => {
  await page.goto(`/iframe.html?id=components-menu--${id}&viewMode=story`);
  await page.locator('#storybook-root *').first().waitFor();
};
const account = (page: Page) =>
  page.getByRole('button', { name: 'Account', exact: true });
const menuitem = (page: Page, name: string) =>
  page.getByRole('menuitem', { name, exact: true });

test.describe('menu', () => {
  test.beforeEach(async ({ page }) => {
    await open(page, 'default');
  });

  test('opens from the keyboard', async ({ page }) => {
    await account(page).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu')).toBeVisible();
    await expect(menuitem(page, 'Profile')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menu')).toBeVisible();
    await expect(menuitem(page, 'Profile')).toBeFocused();
  });

  test('moves with arrows, Home, End and wraps', async ({ page }) => {
    await account(page).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await expect(menuitem(page, 'Settings')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(menuitem(page, 'Archive')).toBeFocused();
    await page.keyboard.press('End');
    await expect(menuitem(page, 'Sign out')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(menuitem(page, 'Profile')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(menuitem(page, 'Sign out')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(menuitem(page, 'Profile')).toBeFocused();
  });

  test('typeahead', async ({ page }) => {
    await account(page).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('s');
    await expect(menuitem(page, 'Settings')).toBeFocused();
    await page.keyboard.press('s');
    await expect(menuitem(page, 'Security')).toBeFocused();
  });

  test('Escape returns focus to the trigger', async ({ page }) => {
    await account(page).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(account(page)).toBeFocused();
  });

  test('toggles on a second click', async ({ page }) => {
    await account(page).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await account(page).click();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(account(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('switching triggers keeps one menu open', async ({ page }) => {
    await account(page).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await page.getByRole('button', { name: 'Actions', exact: true }).click();
    await expect(page.getByRole('menu')).toHaveCount(1);
    await expect(page.getByRole('menu', { name: 'Actions' })).toBeVisible();
  });

  test('an outside click closes without stealing focus', async ({ page }) => {
    await account(page).click();
    await expect(page.getByRole('menu')).toBeVisible();
    const search = page.getByLabel('Search');
    await search.click();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(search).toBeFocused();
  });

  test("follows the document's color-scheme", async ({ page }) => {
    const background = async (scheme: string): Promise<string> => {
      await page.evaluate((value) => {
        document.documentElement.style.colorScheme = value;
      }, scheme);
      await account(page).click();
      const menu = page.getByRole('menu');
      await menu.waitFor();
      const value = await menu.evaluate(
        (el) => getComputedStyle(el).backgroundColor,
      );
      await account(page).click();
      await expect(menu).toHaveCount(0);
      return value;
    };
    const light = await background('light');
    const dark = await background('dark');
    expect(light).not.toBe(dark);
    expect(dark).toBe('rgb(39, 50, 68)');
  });
});

test('stays inside the viewport near the edge', async ({ page }) => {
  await open(page, 'edge');
  await account(page).click();
  const menu = page.getByRole('menu');
  await menu.waitFor();
  const box = await menu.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return {
      top: r.top,
      left: r.left,
      right: r.right,
      bottom: r.bottom,
      width: window.innerWidth,
      height: window.innerHeight,
    };
  });
  expect(box.top).toBeGreaterThanOrEqual(0);
  expect(box.left).toBeGreaterThanOrEqual(0);
  expect(box.right).toBeLessThanOrEqual(box.width);
  expect(box.bottom).toBeLessThanOrEqual(box.height);
});
