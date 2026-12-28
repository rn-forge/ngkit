import { expect, test, type Locator, type Page } from '@playwright/test';

const STRONG = 'var(--rnf-border-strong)';
const ACCENT = 'var(--rnf-accent)';

const handles = (page: Page) => page.locator('.rnf-grid-resize');

const open = async (page: Page): Promise<void> => {
  await page.goto(
    '/iframe.html?id=components-grid--resizable-columns&viewMode=story',
  );
  await handles(page).first().waitFor();
};

const setTokens = (page: Page, tokens: Record<string, string>) =>
  page.locator('rnf-grid').evaluate((el: HTMLElement, values) => {
    for (const [name, value] of Object.entries(values)) {
      el.style.setProperty(name, value);
    }
  }, tokens);

/** Below the header, so neither it nor a handle is hovered. */
const pointerAway = (page: Page) =>
  page.mouse.move(1, (page.viewportSize()?.height ?? 600) - 1);

const hoverHeaderText = (page: Page) =>
  page
    .locator('[role=columnheader]')
    .first()
    .hover({ position: { x: 12, y: 12 } });

/** Whether the handle's line is `css`, read from a probe in the header. */
const lineIs = (handle: Locator, css: string): Promise<boolean> =>
  handle.evaluate((el, value) => {
    const span = document.createElement('span');
    span.style.backgroundColor = value;
    el.closest('.rnf-grid-header')!.append(span);
    const expected = getComputedStyle(span).backgroundColor;
    span.remove();
    return getComputedStyle(el, '::after').backgroundColor === expected;
  }, css);

const expectLine = async (handle: Locator, css: string): Promise<void> => {
  await expect
    .poll(() => lineIs(handle, css), { message: `the line should be ${css}` })
    .toBe(true);
};

const expectLines = async (page: Page, css: string): Promise<void> => {
  const all = await handles(page).all();
  expect(all.length).toBeGreaterThan(1);
  for (const handle of all) await expectLine(handle, css);
};

test.describe('grid dividers', () => {
  test('the default is the strong border, at rest and with the header hovered', async ({
    page,
  }) => {
    await open(page);
    await pointerAway(page);
    await expectLines(page, STRONG);
    await hoverHeaderText(page);
    await expectLines(page, STRONG);
  });

  test('the divider token colours the line at rest', async ({ page }) => {
    await open(page);
    await setTokens(page, { '--rnf-grid-divider': 'transparent' });
    await pointerAway(page);
    await expectLines(page, 'transparent');
    await hoverHeaderText(page);
    await expectLines(page, STRONG);
  });

  test('the hover token colours the lines while the header is hovered', async ({
    page,
  }) => {
    await open(page);
    await setTokens(page, { '--rnf-grid-divider-hover': 'transparent' });
    await pointerAway(page);
    await expectLines(page, STRONG);
    await hoverHeaderText(page);
    await expectLines(page, 'transparent');
  });

  test('a hovered or focused handle keeps the accent', async ({ page }) => {
    await open(page);
    await setTokens(page, {
      '--rnf-grid-divider': 'transparent',
      '--rnf-grid-divider-hover': 'transparent',
    });
    const first = handles(page).first();
    const other = handles(page).nth(1);
    await first.hover();
    await expectLine(first, ACCENT);
    await expectLine(other, 'transparent');

    await pointerAway(page);
    await expect(async () => {
      await page.keyboard.press('Tab');
      await expect(first).toBeFocused({ timeout: 100 });
    }).toPass();
    await expectLine(first, ACCENT);
    await expectLine(other, 'transparent');
  });

  test('forced colours are unchanged', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page);
    await setTokens(page, {
      '--rnf-grid-divider': 'transparent',
      '--rnf-grid-divider-hover': 'transparent',
    });
    await pointerAway(page);
    await expectLines(page, 'CanvasText');
    await hoverHeaderText(page);
    await expectLines(page, 'CanvasText');
  });
});
