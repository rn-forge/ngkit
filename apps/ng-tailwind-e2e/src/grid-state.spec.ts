import { expect, test, type Page } from '@playwright/test';

const kinds = ['empty', 'loading', 'error'] as const;

/** How far a box's sides and top are from the header row and the state element. */
async function insets(page: Page, selector: string) {
  return page.evaluate((target) => {
    const box = (s: string) =>
      document.querySelector(s)?.getBoundingClientRect();
    const header = document
      .querySelector('[role=columnheader]')
      ?.closest('[role=row]')
      ?.getBoundingClientRect();
    const state = box('.rnf-grid-state');
    const block = box(target);
    if (!header || !state || !block) return null;
    return {
      left: block.left - header.left,
      right: header.right - block.right,
      top: block.top - state.top,
    };
  }, selector);
}

/** Polls until the box is `side` px inside the header row and 16 px below the state's top. */
async function expectInset(page: Page, selector: string, side: number) {
  await expect
    .poll(async () => {
      const found = await insets(page, selector);
      return (
        found !== null &&
        Math.abs(found.left - side) <= 0.5 &&
        Math.abs(found.right - side) <= 0.5 &&
        Math.abs(found.top - 16) <= 0.5
      );
    })
    .toBe(true);
}

const builtIn = (kind: (typeof kinds)[number]) =>
  kind === 'loading' ? 'rnf-page-skeleton' : 'rnf-state-block';

const custom = '[data-testid=custom]';

async function open(page: Page, id: string, args = ''): Promise<void> {
  await page.goto(`/iframe.html?id=${id}&viewMode=story${args}`);
  await page.locator('[role=columnheader]').first().waitFor();
}

test.describe('grid state', () => {
  for (const kind of kinds) {
    test(`the built-in ${kind} block is as wide as the header row`, async ({
      page,
    }) => {
      await open(page, `components-grid--${kind}`);
      await expectInset(page, builtIn(kind), 0);
    });

    test(`${kind} template content keeps the cell padding`, async ({
      page,
    }) => {
      await open(
        page,
        'components-grid--state-templates',
        `&args=kind:${kind};templates:all`,
      );
      await expectInset(page, custom, 8);
    });
  }

  test('a template for another state does not pad the built-in error block', async ({
    page,
  }) => {
    await open(
      page,
      'components-grid--state-templates',
      '&args=kind:error;templates:empty',
    );
    await expectInset(page, 'rnf-state-block', 0);
  });

  test('the only supplied template keeps the cell padding', async ({
    page,
  }) => {
    await open(
      page,
      'components-grid--state-templates',
      '&args=kind:empty;templates:empty',
    );
    await expectInset(page, custom, 8);
  });

  test('the loader row text starts where the cell text does', async ({
    page,
  }) => {
    await open(page, 'components-grid--page-error');
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const header = document
            .querySelector('[role=columnheader]')
            ?.closest('[role=row]')
            ?.getBoundingClientRect();
          const start = (s: string) =>
            document.querySelector(s)?.getBoundingClientRect().left;
          const cell = start(
            '[role=row][data-row-index="0"] [role=gridcell] .rnf-grid-text',
          );
          const loader = start('.rnf-grid-loader .rnf-grid-text');
          if (!header || cell === undefined || loader === undefined) {
            return false;
          }
          return (
            Math.abs(cell - header.left - 8) <= 0.5 &&
            Math.abs(loader - cell) <= 0.5
          );
        }),
      )
      .toBe(true);
  });
});
