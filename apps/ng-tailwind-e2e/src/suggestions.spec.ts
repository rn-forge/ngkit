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
      if (field.name === 'autocomplete') {
        await expectNothingChosen(page);
      } else {
        // Leaving the chips input adds the typed text (S9.19.2).
        await expect(page.locator('.rnf-chip-text')).toHaveText([field.text]);
        await expect(logOf(page)).toHaveText('submits 0, picks 1');
      }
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

test.describe('suggestions: leaving the chips input', () => {
  const chipsOf = (page: Page) => page.locator('.rnf-chip-text');

  test.beforeEach(async ({ page }) => {
    await page.goto(
      '/iframe.html?id=components-chipsinput--in-form&viewMode=story',
    );
    await inputOf(page).focus();
  });

  test('one click on Save adds the text and submits', async ({ page }) => {
    await inputOf(page).pressSequentially('x');
    const before = await saveOf(page).boundingBox();
    // Held down, so that a chip drawn at mousedown would move the button away.
    await saveOf(page).click({ delay: 100 });
    await expect(chipsOf(page)).toHaveText(['x']);
    await expect(logOf(page)).toHaveText('submits 1, picks 1');
    await expect
      .poll(async () => (await saveOf(page).boundingBox())?.y)
      .toBeGreaterThan(before?.y ?? Infinity);
  });

  test('Tab adds the text and moves on', async ({ page }) => {
    await inputOf(page).pressSequentially('x');
    await page.keyboard.press('Tab');
    await expect(chipsOf(page)).toHaveText(['x']);
    await expect(saveOf(page)).toBeFocused();
  });

  test('a click on plain text adds the text', async ({ page }) => {
    await inputOf(page).pressSequentially('x');
    await page.getByText('Plain text').click({ delay: 100 });
    await expect(chipsOf(page)).toHaveText(['x']);
  });

  test('a click on a suggestion adds only the suggestion', async ({ page }) => {
    await inputOf(page).pressSequentially('T');
    await page.getByRole('option', { name: 'Tooling' }).click({ delay: 100 });
    await expect(chipsOf(page)).toHaveText(['Tooling']);
  });
});

// Chromium sends `focusout` as it removes the focused text box, while the component is not yet
// destroyed: no different from `blur()`. So the text is added, and nothing may throw.
test('suggestions: removing the focused chips input throws nothing', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  await page.goto(
    '/iframe.html?id=components-chipsinput--removable&viewMode=story',
  );
  await inputOf(page).focus();
  await inputOf(page).pressSequentially('x');
  await page.keyboard.press('F2');
  await expect(inputOf(page)).toHaveCount(0);
  await expect(logOf(page)).toHaveText('picks 1');
  expect(errors).toEqual([]);
});

test.describe('suggestions: requiring a choice', () => {
  const required = [
    {
      name: 'autocomplete',
      story: 'components-autocomplete',
      text: 'jAZZ',
      value: 'jazz',
    },
    {
      name: 'chips input',
      story: 'components-chipsinput',
      text: 'tESTING',
      value: 'Testing',
    },
  ];

  for (const field of required) {
    test.describe(`in the ${field.name}`, () => {
      const open = async (page: Page, args = '') => {
        await page.goto(
          `/iframe.html?id=${field.story}--require-selection&viewMode=story${args}`,
        );
        await inputOf(page).focus();
      };

      /** Types the label and waits for its suggestion to reach the field. */
      const typeLabel = async (page: Page) => {
        await inputOf(page).pressSequentially(field.text);
        await expect(optionsOf(page)).toHaveCount(1);
      };

      const expectChosenValue = async (page: Page) => {
        if (field.name === 'autocomplete') {
          await expect(inputOf(page)).toHaveValue(field.value);
        } else {
          await expect(page.locator('.rnf-chip-text')).toHaveText([
            field.value,
          ]);
          await expect(inputOf(page)).toHaveValue('');
        }
        await expect(logOf(page)).toHaveText(
          `submits 0, picks 1, unmatched none, value ${field.value}`,
        );
      };

      test('Tab chooses a whole label in another case', async ({ page }) => {
        await open(page);
        await typeLabel(page);
        await page.keyboard.press('Tab');
        await expectChosenValue(page);
      });

      test('one click on Save clears unmatched text and submits', async ({
        page,
      }) => {
        await open(page);
        await inputOf(page).pressSequentially('zzz');
        // Held down, so that an error drawn at mousedown would move the button away.
        await saveOf(page).click({ delay: 100 });
        await expect(inputOf(page)).toHaveValue('');
        await expect(logOf(page)).toHaveText(
          'submits 1, picks 0, unmatched zzz, value',
        );
        await expect(page.getByText('Choose one from the list')).toBeVisible();
      });

      test('the text waits while loading', async ({ page }) => {
        await open(page, '&args=loading:!true');
        await typeLabel(page);
        await page.keyboard.press('Tab');
        await expect(saveOf(page)).toBeFocused();
        await expect(inputOf(page)).toHaveValue(field.text);
        await page.getByRole('button', { name: 'Finish loading' }).click();
        await expectChosenValue(page);
        await expect(listOf(page)).toHaveCount(0);
      });

      test('Enter keeps unmatched text and does not submit', async ({
        page,
      }) => {
        await open(page);
        await inputOf(page).pressSequentially('zzz');
        await page.keyboard.press('Enter');
        await expect(inputOf(page)).toHaveValue('zzz');
        await expect(logOf(page)).toHaveText(
          'submits 0, picks 0, unmatched none, value',
        );
      });
    });
  }
});
