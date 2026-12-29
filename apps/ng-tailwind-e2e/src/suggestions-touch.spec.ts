import { expect, test, type Locator, type Page } from '@playwright/test';

/** S9.19.4: suggestions are easy to tap, in both fields. */

const fields = [
  {
    name: 'autocomplete',
    story: 'components-autocomplete',
  },
  {
    name: 'chips input',
    story: 'components-chipsinput',
  },
];

const inputOf = (page: Page) => page.locator('input[role="combobox"]');
const optionsOf = (page: Page) => page.getByRole('option');
const listOf = (page: Page) => page.getByRole('listbox');
const logOf = (page: Page) => page.getByTestId('log');

async function go(page: Page, story: string): Promise<void> {
  await page.goto(`/iframe.html?id=${story}--long-list&viewMode=story`);
}

const coarse = (page: Page) =>
  page.evaluate(() => matchMedia('(pointer: coarse)').matches);

const heightsOf = (options: Locator) =>
  options.evaluateAll((els) =>
    els.map((el) => el.getBoundingClientRect().height),
  );

/** Swipes by CDP touch events, which scroll as a finger does. */
async function swipe(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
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
}

test.describe('suggestions by touch', () => {
  test.use({ hasTouch: true });

  for (const field of fields) {
    test(`the ${field.name} has rows a finger can tap and scroll`, async ({
      page,
    }) => {
      await go(page, field.story);
      await expect.poll(() => coarse(page)).toBe(true);

      await inputOf(page).tap();
      await inputOf(page).pressSequentially('i');
      await expect(optionsOf(page)).toHaveCount(30);
      await expect
        .poll(async () => Math.min(...(await heightsOf(optionsOf(page)))))
        .toBeGreaterThanOrEqual(44);

      const box = (await optionsOf(page).nth(1).boundingBox())!;
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await expect(listOf(page)).toHaveCount(0);
      await expect(logOf(page)).toHaveText('picks 1');
      if (field.name === 'autocomplete') {
        await expect(inputOf(page)).toHaveValue('Item 2');
      } else {
        await expect(page.locator('.rnf-chip-text')).toHaveText(['Item 2']);
        // The box clears after a render.
        await expect(inputOf(page)).toHaveValue('');
      }

      await inputOf(page).pressSequentially('i');
      await expect(optionsOf(page)).toHaveCount(30);
      const list = (await listOf(page).boundingBox())!;
      const x = list.x + list.width / 2;
      await swipe(
        page,
        { x, y: list.y + list.height - 20 },
        { x, y: list.y + 20 },
      );
      await expect
        .poll(() => listOf(page).evaluate((el) => el.scrollTop))
        .toBeGreaterThan(0);
      await expect(logOf(page)).toHaveText('picks 1');
      await expect(listOf(page)).toBeVisible();
    });
  }
});

test.describe('suggestions by mouse', () => {
  for (const field of fields) {
    test(`the ${field.name} keeps its low rows`, async ({ page }) => {
      await go(page, field.story);
      await expect.poll(() => coarse(page)).toBe(false);
      await inputOf(page).click();
      await inputOf(page).pressSequentially('i');
      await expect(optionsOf(page)).toHaveCount(30);
      await expect
        .poll(async () => Math.max(...(await heightsOf(optionsOf(page)))))
        .toBeLessThan(40);
    });
  }
});
