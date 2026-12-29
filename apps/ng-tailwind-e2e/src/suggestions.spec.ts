import { expect, test, type Locator, type Page } from '@playwright/test';

/** S9.19.1: nothing is chosen until the user chooses it, in both fields. */

interface Field {
  name: string;
  story: string;
  /** Text that matches several suggestions, and how many. */
  text: string;
  matches: number;
  /** A string that matches none. */
  unmatched: string;
}

const fields: readonly Field[] = [
  {
    name: 'autocomplete',
    story: 'components-autocomplete',
    text: 'ro',
    matches: 2,
    unmatched: 'zzz',
  },
  {
    name: 'chips input',
    story: 'components-chipsinput',
    text: 'T',
    matches: 3,
    unmatched: 'zzz',
  },
];

const inputOf = (page: Page) => page.locator('input[role="combobox"]');
const optionsOf = (page: Page) => page.getByRole('option');
const listOf = (page: Page) => page.getByRole('listbox');
const logOf = (page: Page) => page.getByTestId('log');
const saveOf = (page: Page) => page.getByRole('button', { name: 'Save' });

async function go(page: Page, field: Field, story: string): Promise<void> {
  await page.goto(`/iframe.html?id=${field.story}--${story}&viewMode=story`);
}

/** Types the field's text and waits for the list of its last character. */
async function typeText(page: Page, field: Field): Promise<void> {
  await inputOf(page).focus();
  await inputOf(page).pressSequentially(field.text);
  await expect(optionsOf(page)).toHaveCount(field.matches);
}

/** The text of a suggestion, without the marker of a new value. */
async function textOf(option: Locator): Promise<string> {
  return option.evaluate((el) => el.firstChild?.textContent?.trim() ?? '');
}

/** The option at `index` is chosen: it is the input's value, or a chip. */
async function expectChosen(
  page: Page,
  field: Field,
  value: string,
): Promise<void> {
  await expect(listOf(page)).toHaveCount(0);
  if (field.name === 'autocomplete') {
    await expect(inputOf(page)).toHaveValue(value.toLowerCase());
  } else {
    await expect(page.locator('.rnf-chip-text')).toHaveText([value]);
  }
}

async function expectNothingChosen(page: Page): Promise<void> {
  await expect(logOf(page)).toHaveText('submits 0, picks 0');
  await expect(page.locator('.rnf-chip')).toHaveCount(0);
}

/** Presses Down and returns the text of the highlighted option. */
async function highlightFirst(page: Page): Promise<string> {
  await page.keyboard.press('ArrowDown');
  const first = optionsOf(page).first();
  await expect(first).toHaveAttribute('data-highlighted', 'true');
  return textOf(first);
}

for (const field of fields) {
  test.describe(`suggestions in the ${field.name}`, () => {
    test('Enter chooses the highlighted suggestion without submitting', async ({
      page,
    }) => {
      await go(page, field, 'in-form');
      await typeText(page, field);
      const value = await highlightFirst(page);
      await page.keyboard.press('Enter');
      await expectChosen(page, field, value);
      await expect(inputOf(page)).toBeFocused();
      await expect(logOf(page)).toContainText('submits 0');
    });

    test('Tab chooses it and moves to the next control', async ({ page }) => {
      await go(page, field, 'in-form');
      await typeText(page, field);
      const value = await highlightFirst(page);
      await page.keyboard.press('Tab');
      await expectChosen(page, field, value);
      await expect(saveOf(page)).toBeFocused();
    });

    test('Shift+Tab chooses nothing', async ({ page }) => {
      await go(page, field, 'in-form');
      await typeText(page, field);
      await highlightFirst(page);
      await page.keyboard.press('Shift+Tab');
      await expect(inputOf(page)).not.toBeFocused();
      await expectNothingChosen(page);
    });

    test('Enter with nothing highlighted chooses no suggestion', async ({
      page,
    }) => {
      await go(page, field, 'in-form');
      await typeText(page, field);
      await page.keyboard.press('Enter');
      await expect(listOf(page)).toHaveCount(0);
      if (field.name === 'autocomplete') {
        await expect(logOf(page)).toHaveText('submits 1, picks 0');
        await expect(inputOf(page)).toHaveValue(field.text);
      } else {
        await expect(page.locator('.rnf-chip-text')).toHaveText([field.text]);
        await expect(logOf(page)).toContainText('submits 0');
      }
    });

    test('a click chooses an option and keeps the focus', async ({ page }) => {
      await go(page, field, 'in-form');
      await typeText(page, field);
      const second = optionsOf(page).nth(1);
      const value = await textOf(second);
      await second.click();
      await expectChosen(page, field, value);
      await expect(inputOf(page)).toBeFocused();
    });

    test('no option is highlighted on open', async ({ page }) => {
      await go(page, field, 'in-form');
      await typeText(page, field);
      await expect
        .poll(() =>
          optionsOf(page).evaluateAll(
            (els) =>
              new Set(els.map((el) => getComputedStyle(el).backgroundColor))
                .size,
          ),
        )
        .toBe(1);
      await expect(inputOf(page)).not.toHaveAttribute('aria-activedescendant');
    });

    for (const overlay of ['Popover', 'Modal']) {
      const panelOf = (page: Page) =>
        page.locator(overlay === 'Popover' ? 'rnf-popover' : 'rnf-modal');

      const openOverlay = async (page: Page) => {
        await go(page, field, 'in-overlays');
        await page.getByRole('button', { name: overlay, exact: true }).click();
        await expect(panelOf(page)).toBeVisible();
      };

      test(`Escape closes the list, then the ${overlay}`, async ({ page }) => {
        await openOverlay(page);
        await typeText(page, field);
        await page.keyboard.press('Escape');
        await expect(listOf(page)).toHaveCount(0);
        await expect(panelOf(page)).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(panelOf(page)).toHaveCount(0);
      });

      test(`one Escape closes the ${overlay} when nothing matches`, async ({
        page,
      }) => {
        await openOverlay(page);
        await inputOf(page).focus();
        await inputOf(page).pressSequentially(field.unmatched);
        await expect(inputOf(page)).toHaveAttribute('aria-expanded', 'true');
        // The list of an earlier character goes with the next render.
        await expect(listOf(page)).toHaveCount(0);
        await page.keyboard.press('Escape');
        await expect(panelOf(page)).toHaveCount(0);
      });
    }
  });
}
