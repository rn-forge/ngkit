import { expect, test, type Locator, type Page } from '@playwright/test';

const open = async (page: Page, id: string): Promise<void> => {
  await page.goto(`/iframe.html?id=components-tabs--${id}&viewMode=story`);
  await page.locator('#storybook-root button').first().waitFor();
};
const tab = (page: Page, name: string) => page.getByRole('tab', { name });
const disableSelected = (page: Page) =>
  page.getByRole('button', { name: 'Disable the selected tab' }).click();

type Property = 'color' | 'border-bottom-color' | 'outline-color';

const style = (element: Locator, property: string): Promise<string> =>
  element.evaluate(
    (el, p) => getComputedStyle(el).getPropertyValue(p),
    property,
  );

/** The computed value of `css` as a colour, read from a probe beside `element`. */
const probe = (element: Locator, css: string): Promise<string> =>
  element.evaluate((el, value) => {
    const span = document.createElement('span');
    span.style.color = value;
    el.parentElement!.append(span);
    const color = getComputedStyle(span).color;
    span.remove();
    return color;
  }, css);

const expectColor = async (
  element: Locator,
  property: Property,
  css: string,
): Promise<void> => {
  await expect
    .poll(
      async () =>
        (await style(element, property)) === (await probe(element, css)),
      {
        message: `${property} should be ${css}`,
      },
    )
    .toBe(true);
};

const half = (token: string) =>
  `color-mix(in srgb, var(${token}) 50%, transparent)`;

test.describe('tabs', () => {
  test('a disabled tab is its enabled colour at half strength', async ({
    page,
  }) => {
    await open(page, 'disabled');
    await expectColor(tab(page, 'Checks'), 'color', half('--rnf-text-muted'));
    await expect(tab(page, 'Checks')).toHaveCSS('opacity', '1');
    await expectColor(tab(page, 'Notes'), 'color', 'var(--rnf-text-muted)');
    await expectColor(tab(page, 'Tags'), 'color', 'var(--rnf-text)');
    await expectColor(
      tab(page, 'Tags'),
      'border-bottom-color',
      'var(--rnf-accent)',
    );
  });

  test('a selected tab that becomes disabled keeps a dimmed underline', async ({
    page,
  }) => {
    await open(page, 'selected-disabled');
    await disableSelected(page);
    const tags = tab(page, 'Tags');
    await expect(tags).toHaveAttribute('aria-disabled', 'true');
    await expect(tags).toHaveAttribute('aria-selected', 'true');
    await expectColor(tags, 'color', half('--rnf-text'));
    await expectColor(tags, 'border-bottom-color', half('--rnf-accent'));
  });

  test('a disabled tab keeps the full focus outline', async ({ page }) => {
    await open(page, 'disabled');
    await tab(page, 'Tags').focus();
    await page.keyboard.press('ArrowRight');
    const checks = tab(page, 'Checks');
    await expect(checks).toBeFocused();
    await expect(checks).toHaveCSS('outline-style', 'solid');
    await expectColor(checks, 'outline-color', 'var(--rnf-focus)');
  });

  test('forced colours show a disabled tab as GrayText', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page, 'disabled');
    await expectColor(tab(page, 'Checks'), 'color', 'GrayText');

    await open(page, 'selected-disabled');
    await disableSelected(page);
    const tags = tab(page, 'Tags');
    await expect(tags).toHaveAttribute('aria-disabled', 'true');
    await expectColor(tags, 'color', 'GrayText');
    await expectColor(tags, 'border-bottom-color', 'Highlight');
  });
});
