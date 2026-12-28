import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page, story: string): Promise<void> => {
  await page.goto(
    `/iframe.html?id=components-segmentedcontrol--${story}&viewMode=story`,
  );
  await page.locator('#storybook-root [role="radiogroup"]').first().waitFor();
};
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true });
const output = (page: Page) => page.getByTestId('value');

test.describe('segmented control', () => {
  test('arrow keys choose, skip disabled options and wrap', async ({
    page,
  }) => {
    await open(page, 'disabled-option');
    const radios = page.getByRole('radio');
    await page.keyboard.press('Tab');
    await expect(radios.nth(0)).toBeFocused();
    await expect(page.locator('input:checked')).toHaveCount(0);
    await page.keyboard.press('ArrowRight');
    await expect(radios.nth(2)).toBeChecked();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(radios.nth(0)).toBeChecked();

    await open(page, 'with-counts');
    await radio(page, 'All 128').focus();
    await page.keyboard.press('ArrowRight');
    await expect(output(page)).toHaveText('ready (1)');
  });

  test('Space chooses the focused option', async ({ page }) => {
    await open(page, 'disabled-option');
    const first = page.getByRole('radio').nth(0);
    await page.keyboard.press('Tab');
    await expect(first).toBeFocused();
    await expect(first).not.toBeChecked();
    await page.keyboard.press('Space');
    await expect(first).toBeChecked();
  });

  test('the count is part of the accessible name', async ({ page }) => {
    await open(page, 'with-counts');
    await expect(radio(page, 'Ready 96')).toBeVisible();
  });

  test('two controls are independent', async ({ page }) => {
    await open(page, 'with-counts');
    await radio(page, 'Board').check();
    await expect(radio(page, 'Board')).toBeChecked();
    await expect(radio(page, 'All 128')).toBeChecked();
    await expect(output(page)).toHaveText('all (0)');
  });

  test('new counts keep the keyboard focus', async ({ page }) => {
    await open(page, 'with-counts');
    const ready = page.getByRole('radio', { name: /^Ready / });
    await ready.focus();
    await page
      .getByRole('button', { name: 'New counts' })
      .evaluate((el: HTMLElement) => el.click());
    await expect(radio(page, 'Ready 96')).toHaveCount(0);
    await expect(ready).toBeFocused();
  });

  test('it scrolls inside itself', async ({ page }) => {
    await open(page, 'narrow');
    const host = page.getByRole('radiogroup');
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      )
      .toBe(0);
    await expect
      .poll(() => host.evaluate((el) => el.scrollWidth - el.clientWidth))
      .toBeGreaterThan(0);
    const last = page.getByRole('radio').last();
    await page.getByRole('radio').first().focus();
    await page.keyboard.press('ArrowLeft');
    await expect(last).toBeChecked();
    await expect(async () => {
      const outer = (await host.boundingBox())!;
      const inner = (await last.boundingBox())!;
      expect(inner.x).toBeGreaterThanOrEqual(outer.x);
      expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width);
    }).toPass();
  });

  test('its height matches a default button', async ({ page }) => {
    await open(page, 'with-counts');
    const host = page.getByRole('radiogroup', { name: 'State' });
    const button = page.getByRole('button', { name: 'Set ready' });
    await expect(async () => {
      expect((await host.boundingBox())!.height).toBe(
        (await button.boundingBox())!.height,
      );
    }).toPass();
  });

  test('the checked option has a border, also in forced colours', async ({
    page,
  }) => {
    await open(page, 'with-counts');
    const faces = page
      .getByRole('radiogroup', { name: 'State' })
      .locator('.rnf-segment-face');
    const style = (index: number, property: string) =>
      faces
        .nth(index)
        .evaluate(
          (el, name) => getComputedStyle(el).getPropertyValue(name),
          property,
        );
    await expect(async () => {
      expect(await style(0, 'border-top-color')).not.toBe(
        await style(1, 'border-top-color'),
      );
    }).toPass();

    await page.emulateMedia({ forcedColors: 'active' });
    // The system colour, as this browser resolves it.
    const highlight = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('div'));
      probe.style.cssText =
        'forced-color-adjust:none;background-color:Highlight';
      const colour = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return colour;
    });
    await expect.poll(() => style(0, 'background-color')).toBe(highlight);
  });
});
