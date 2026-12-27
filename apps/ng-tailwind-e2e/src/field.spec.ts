import { expect, test, type Locator, type Page } from '@playwright/test';

const open = async (page: Page): Promise<void> => {
  await page.goto(
    '/iframe.html?id=components-field--hidden-label&viewMode=story',
  );
  await page.locator('#storybook-root input').first().waitFor();
};

const box = async (element: Locator) => (await element.boundingBox())!;

const fieldOf = (page: Page, index: number) =>
  page.locator('rnf-field').nth(index);

/** The distance from the Year input's bottom to the hint's top. */
const hintGap = async (page: Page): Promise<number> => {
  const year = fieldOf(page, 2);
  const input = await box(year.locator('input'));
  const hint = await box(year.locator('.rnf-field-hint'));
  return Math.round(hint.y - (input.y + input.height));
};

test.describe('field', () => {
  test('a hidden label takes no space', async ({ page }) => {
    await open(page);
    const field = fieldOf(page, 0);
    await expect
      .poll(async () => {
        const outer = await box(field);
        const inner = await box(field.locator('input'));
        return outer.height - inner.height;
      })
      .toBe(0);
    await expect
      .poll(() =>
        page
          .getByTestId('scroller')
          .evaluate(
            (el) =>
              el.scrollHeight <= el.clientHeight &&
              el.scrollWidth <= el.clientWidth,
          ),
      )
      .toBe(true);
  });

  test('the control keeps its accessible name', async ({ page }) => {
    await open(page);
    for (const [index, name] of ['Search', 'Code'].entries()) {
      await expect(
        page.getByRole('textbox', { name, exact: true }),
      ).toBeVisible();
      const label = fieldOf(page, index).locator('label');
      await expect(label).not.toHaveCSS('display', 'none');
      await expect(label).toHaveCSS('visibility', 'visible');
    }
  });

  test('hint and error stay visible, spaced as with a label', async ({
    page,
  }) => {
    await open(page);
    const year = fieldOf(page, 2);
    await expect(year.locator('.rnf-field-hint')).toBeVisible();
    await expect(year.locator('.rnf-field-error')).toBeVisible();
    await expect.poll(() => hintGap(page)).toBe(4);
    await page.getByTestId('toggle').uncheck();
    await expect(year).not.toHaveClass(/rnf-field-label-hidden/);
    await expect.poll(() => hintGap(page)).toBe(4);
  });

  test('it can change while shown', async ({ page }) => {
    await open(page);
    const field = fieldOf(page, 0);
    const input = field.locator('input');
    const label = field.locator('label');
    await input.fill('Kind of Blue');
    await page.getByTestId('toggle').uncheck();
    await expect
      .poll(async () => {
        const text = await box(label);
        const control = await box(input);
        return text.height > 1 && text.y + text.height <= control.y;
      })
      .toBe(true);
    await expect
      .poll(async () => (await box(field)).height - (await box(input)).height)
      .toBeGreaterThan(0);
    await expect(input).toHaveValue('Kind of Blue');
  });
});
