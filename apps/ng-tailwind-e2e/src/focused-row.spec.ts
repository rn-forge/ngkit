import { expect, test, type Locator, type Page } from '@playwright/test';

const storyId = 'components-grid--row-click-focus';

async function open(page: Page): Promise<void> {
  await page.goto(`/iframe.html?id=${storyId}&viewMode=story`);
  await page.locator('[role=gridcell]').first().waitFor();
}

const row = (page: Page, index: number) =>
  page.locator(`[role=row][data-row-index="${index}"]`);
const text = (page: Page, index: number) =>
  row(page, index).getByText(`Customer ${index + 1}`, { exact: true });

const setTokens = (page: Page, tokens: Record<string, string>) =>
  page.locator('rnf-grid').evaluate((el: HTMLElement, values) => {
    for (const [name, value] of Object.entries(values)) {
      el.style.setProperty(name, value);
    }
  }, tokens);

/** Away from every row, so none is hovered. */
const pointerAway = (page: Page) =>
  page.mouse.move(1, (page.viewportSize()?.height ?? 600) - 1);

/** The computed colour of `css`, read from a probe beside the row. */
const colorOf = (target: Locator, css: string): Promise<string> =>
  target.evaluate((el, value) => {
    const span = document.createElement('span');
    span.style.backgroundColor = value;
    el.parentElement!.append(span);
    const color = getComputedStyle(span).backgroundColor;
    span.remove();
    return color;
  }, css);

const styleOf = (target: Locator) =>
  target.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      width: s.outlineWidth,
      style: s.outlineStyle,
      color: s.outlineColor,
      background: s.backgroundColor,
    };
  });

const expectOutline = async (
  target: Locator,
  css: string,
  width = '1px',
): Promise<void> => {
  const color = await colorOf(target, css);
  await expect
    .poll(() => styleOf(target))
    .toMatchObject({ width, style: 'solid', color });
};

const expectBackground = async (
  target: Locator,
  css: string,
): Promise<void> => {
  const background = await colorOf(target, css);
  await expect.poll(() => styleOf(target)).toMatchObject({ background });
};

test.describe('focused row', () => {
  test('a mouse click marks the row, and the mark stays outside the grid', async ({
    page,
  }) => {
    await open(page);
    await text(page, 2).click();
    await expectOutline(row(page, 2), 'var(--rnf-accent)');
    await page.getByTestId('outside').click();
    await expect(page.getByTestId('outside')).toBeFocused();
    await expectOutline(row(page, 2), 'var(--rnf-accent)');
    await expect(row(page, 1)).toHaveCSS('outline-style', 'none');
  });

  test('shows with the selected and hovered backgrounds', async ({ page }) => {
    await open(page);
    await text(page, 2).click();
    await row(page, 2).locator('.rnf-grid-check').click();
    await pointerAway(page);
    await expectBackground(row(page, 2), 'var(--rnf-grid-row-selected)');
    await expectOutline(row(page, 2), 'var(--rnf-accent)');
    await text(page, 4).click();
    await expectBackground(row(page, 4), 'var(--rnf-grid-row-hover)');
    await expectOutline(row(page, 4), 'var(--rnf-accent)');
  });

  test('the keyboard ring replaces it', async ({ page }) => {
    await open(page);
    await text(page, 2).click();
    await expectOutline(row(page, 2), 'var(--rnf-accent)');
    await page.keyboard.press('ArrowDown');
    await expect(row(page, 3)).toBeFocused();
    await expectOutline(row(page, 3), 'var(--rnf-focus)', '2px');
  });

  test('transparent removes it, and forced colours draw it', async ({
    page,
  }) => {
    await open(page);
    await text(page, 2).click();
    await page.getByTestId('outside').click();
    await setTokens(page, { '--rnf-grid-row-focused': 'transparent' });
    await expectOutline(row(page, 2), 'transparent');
    await page.emulateMedia({ forcedColors: 'active' });
    await expectOutline(row(page, 2), 'Highlight');
  });
});
