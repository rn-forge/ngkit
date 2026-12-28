import { expect, test, type Page } from '@playwright/test';

const radio = (page: Page, name: string) =>
  page.getByRole('menuitemradio', { name, exact: true });
const output = (page: Page) => page.getByTestId('field');
const openMenu = async (page: Page): Promise<void> => {
  await page.getByRole('button', { name: 'Missing', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(radio(page, 'Any')).toBeFocused();
};

test.describe('menu radio', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(
      '/iframe.html?id=components-menu--single-choice&viewMode=story',
    );
    await page.locator('#storybook-root *').first().waitFor();
    await openMenu(page);
  });

  test('Space chooses and keeps the menu open', async ({ page }) => {
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');
    await expect(output(page)).toHaveText('Artist (1)');
    await expect(page.getByRole('menu')).toBeVisible();
    await expect(radio(page, 'Artist')).toHaveAttribute('aria-checked', 'true');
    await expect(radio(page, 'Artist')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(output(page)).toHaveText('Artist (2)');
    await expect(page.getByRole('menu')).toBeVisible();
  });

  test('Enter and a click close it', async ({ page }) => {
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(output(page)).toHaveText('Artist (1)');
    await page.getByRole('button', { name: 'Missing', exact: true }).click();
    await radio(page, 'Title').click();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(output(page)).toHaveText('Title (2)');
  });

  test('a refused choice stays unmarked', async ({ page }) => {
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(radio(page, 'Genre')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(output(page)).toHaveText('Any (1)');
    await expect(radio(page, 'Genre')).toHaveAttribute('aria-checked', 'false');
    await expect(radio(page, 'Any')).toHaveAttribute('aria-checked', 'true');
  });

  test('the keys treat all items alike', async ({ page }) => {
    const clear = page.getByRole('menuitem', { name: 'Clear', exact: true });
    await page.keyboard.press('End');
    await expect(clear).toBeFocused();
    await page.keyboard.press('Home');
    await expect(radio(page, 'Any')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(clear).toBeFocused();
    await page.keyboard.press('t');
    await expect(radio(page, 'Title')).toBeFocused();
  });

  test('a disabled item is focusable and inert', async ({ page }) => {
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
    await expect(radio(page, 'Year')).toBeFocused();
    await page.keyboard.press('Space');
    await page.keyboard.press('Enter');
    // A later choice proves both keys were handled and counted nothing.
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(radio(page, 'Artist')).toBeFocused();
    await expect(output(page)).toHaveText('Any (0)');
    await expect(page.getByRole('menu')).toBeVisible();
    await expect(radio(page, 'Year')).toHaveAttribute('aria-checked', 'false');
  });

  test('labels line up and the mark shows in forced colours', async ({
    page,
  }) => {
    const textStart = (name: string) =>
      radio(page, name).evaluate((el) => {
        const text = Array.from(el.childNodes).find(
          (node) =>
            node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
        ) as Text;
        const range = document.createRange();
        range.setStart(text, text.data.length - text.data.trimStart().length);
        range.setEnd(text, text.data.trimEnd().length);
        return range.getBoundingClientRect().x;
      });
    await expect
      .poll(async () => (await textStart('Any')) - (await textStart('Artist')))
      .toBe(0);
    await page.emulateMedia({ forcedColors: 'active' });
    const mark = radio(page, 'Any').locator('.rnf-menu-item-mark');
    await expect(mark).toHaveCSS('visibility', 'visible');
    await expect
      .poll(() =>
        radio(page, 'Any').evaluate((el) => {
          const tick = el.querySelector('.rnf-menu-item-mark') as Element;
          return (
            getComputedStyle(tick).borderRightColor ===
            getComputedStyle(el).color
          );
        }),
      )
      .toBe(true);
    await expect(
      radio(page, 'Artist').locator('.rnf-menu-item-mark'),
    ).toHaveCSS('visibility', 'hidden');
  });
});
