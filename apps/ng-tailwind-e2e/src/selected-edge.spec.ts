import { expect, test, type Page } from '@playwright/test';

const TRANSPARENT = 'transparent';
const ACCENT = 'var(--rnf-accent)';

const row = (page: Page, index: number) =>
  page.locator(`[role=row][data-row-index="${index}"]`);

async function open(
  page: Page,
  id = 'components-grid--row-click',
  args = '&args=rowClick:select',
): Promise<void> {
  await page.goto(`/iframe.html?id=${id}&viewMode=story${args}`);
  await page.locator('[role=gridcell]').first().waitFor();
}

const clickRow = (page: Page, index: number) =>
  row(page, index)
    .getByText(`Customer ${index + 1}`, { exact: true })
    .click();

const setTokens = (page: Page, tokens: Record<string, string>) =>
  page.locator('rnf-grid').evaluate((el: HTMLElement, values) => {
    for (const [name, value] of Object.entries(values)) {
      el.style.setProperty(name, value);
    }
  }, tokens);

/** The computed style of the row's `::before`, the selected edge. */
const line = (page: Page, index: number) =>
  row(page, index).evaluate((el) => {
    const { content, backgroundColor, width, height, left, right } =
      getComputedStyle(el, '::before');
    return { content, backgroundColor, width, height, left, right };
  });

/** `css` as a computed colour, read from a probe in the grid. */
const colour = (page: Page, css: string): Promise<string> =>
  page.locator('.rnf-grid-table').evaluate((el, value) => {
    const span = document.createElement('span');
    span.style.backgroundColor = value;
    el.append(span);
    const computed = getComputedStyle(span).backgroundColor;
    span.remove();
    return computed;
  }, css);

const expectLine = async (
  page: Page,
  index: number,
  expected: Partial<Awaited<ReturnType<typeof line>>>,
): Promise<void> => {
  await expect.poll(() => line(page, index)).toMatchObject(expected);
};

const expectEdge = (page: Page, index: number) =>
  expectLine(page, index, { content: '""', width: '3px' });

const expectNoEdge = (page: Page, index: number) =>
  expectLine(page, index, { content: 'none' });

/** The boxes of the row's cells and of the headers. */
const boxes = (page: Page, index: number) =>
  row(page, index)
    .locator('[role=gridcell]')
    .or(page.locator('[role=columnheader]'))
    .evaluateAll((els) =>
      els.map((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return [x, y, width, height];
      }),
    );

test.describe('selected edge', () => {
  test('the default is transparent and takes no space', async ({ page }) => {
    await open(page);
    const before = await boxes(page, 2);
    await clickRow(page, 2);
    const height = await row(page, 2).evaluate(
      (el) => `${el.getBoundingClientRect().height}px`,
    );
    await expectLine(page, 2, {
      content: '""',
      backgroundColor: await colour(page, TRANSPARENT),
      width: '3px',
      height,
    });
    await expect.poll(() => boxes(page, 2)).toEqual(before);
    await expectNoEdge(page, 3);
  });

  test('the token colours the line', async ({ page }) => {
    await open(page);
    await setTokens(page, { '--rnf-grid-row-selected-edge': ACCENT });
    await clickRow(page, 2);
    const expected = {
      content: '""',
      backgroundColor: await colour(page, ACCENT),
      left: '0px',
    };
    await expectLine(page, 2, expected);
    await row(page, 2).hover();
    await expectLine(page, 2, expected);
  });

  test('it is on the right in a right-to-left document', async ({ page }) => {
    await open(page);
    await page.evaluate(() => (document.documentElement.dir = 'rtl'));
    await clickRow(page, 2);
    await expectLine(page, 2, { content: '""', right: '0px' });
    await expect.poll(async () => (await line(page, 2)).left).not.toBe('0px');
  });

  test('it shows in single mode and on all matching rows', async ({ page }) => {
    await open(page, 'components-grid--single-selection', '');
    await clickRow(page, 2);
    await expectEdge(page, 2);

    await open(page, 'components-grid--default', '');
    await page.locator('.rnf-grid-header input[type=checkbox]').click();
    await page.locator('.rnf-grid-banner button').click();
    for (const index of [0, 1, 2]) await expectEdge(page, index);
    await row(page, 1).locator('.rnf-grid-check-cell').click();
    await expectNoEdge(page, 1);
    await expectEdge(page, 0);
  });

  test('forced colours draw it in Highlight', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page);
    await clickRow(page, 2);
    await expectLine(page, 2, {
      content: '""',
      backgroundColor: await colour(page, 'Highlight'),
    });
  });
});
