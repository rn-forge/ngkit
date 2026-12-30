import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const tokensStory = 'foundations-tokens--tokens';
const buttonStories = [
  'components-button--default',
  'components-button--buttons',
  'components-button--buttons-disabled',
  'components-button--buttons-busy',
  'components-button--links',
  'components-button--links-disabled',
  'components-button--links-busy',
];
const badgeStories = ['components-statusbadge--tones'];
const stateStories = [
  'components-stateblock--tones',
  'components-emptystate--default',
];
const fieldStories = [
  'components-field--states',
  'components-field--hidden-label',
];
const autocompleteStory = 'components-autocomplete--default';
const chipsStory = 'components-chipsinput--default';
const toolbarStory = 'components-toolbar--default';
const selectionChipStory = 'components-selectionchip--in-toolbar';
const fileDropStory = 'components-filedrop--default';
const themeToggleStory = 'components-themetoggle--default';
const menuStory = 'components-menu--default';
const popoverStory = 'components-popover--form';
const tabsStory = 'components-tabs--default';
const tooltipStory = 'components-tooltip--default';
const timeRangeStory = 'components-timerange--default';
const sliderStory = 'components-slider--default';
const segmentedControlStories = [
  'components-segmentedcontrol--with-counts',
  'components-segmentedcontrol--disabled-option',
  'components-segmentedcontrol--narrow',
];
const tabsDisabledStory = 'components-tabs--disabled';
const gridStories = [
  'components-grid--default',
  'components-grid--single-selection',
  'components-grid--selected-edge',
  'components-grid--empty',
  'components-grid--loading',
  'components-grid--error',
  'components-grid--page-error',
  'components-grid--state-templates',
  'components-grid--column-manager',
  'components-grid--column-manager-toolbar-end',
  'components-grid--resizable-columns',
  'components-grid--row-click',
  'components-grid--row-click-focus',
  'components-grid--reorderable',
  'components-grid--focus-row',
];
const triStateStory = 'components-tristatefield--mixed';
const progressStories = ['components-progressbar--sizes'];
const skeletonStories = [
  'components-pageskeleton--loading',
  'components-pageskeleton--stalled',
];
const paletteStories = [
  'components-commandpalette--default',
  'components-commandpalette--with-fallback',
];
const modalStories = [
  'components-modal--dialog',
  'components-modal--drawer',
  'components-modal--dirty',
  'components-confirm--neutral',
  'components-confirm--danger',
];

async function open(page: Page, id: string): Promise<void> {
  await page.goto(`/iframe.html?id=${id}&viewMode=story`);
  await page.locator('#storybook-root *').first().waitFor();
}

/** Parses a computed `rgb()`, `rgba()` or `color(srgb ...)` value into 0-1 channels and alpha. */
function parseColour(value: string): { rgb: number[]; alpha: number } {
  const srgb = /^color\(srgb\s+([^)]+)\)$/.exec(value);
  if (srgb) {
    const [channels, alpha] = srgb[1].split('/');
    return {
      rgb: channels.trim().split(/\s+/).map(Number),
      alpha: alpha === undefined ? 1 : Number(alpha),
    };
  }
  const rgb = /^rgba?\(([^)]+)\)$/.exec(value);
  if (rgb) {
    const parts = rgb[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number);
    return {
      rgb: parts.slice(0, 3).map((c) => c / 255),
      alpha: parts[3] ?? 1,
    };
  }
  throw new Error(`Unsupported computed colour: ${value}`);
}

/** WCAG 2.1 contrast ratio of two opaque colours. */
function contrast(a: string, b: string): number {
  const luminance = (value: string): number => {
    const [r, g, bl] = parseColour(value).rgb.map((c) =>
      c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`colorScheme ${colorScheme}`, () => {
    test.use({ colorScheme });

    for (const id of [
      tokensStory,
      ...buttonStories,
      ...badgeStories,
      ...stateStories,
      ...gridStories,
    ]) {
      test(`axe reports no color-contrast violation: ${id}`, async ({
        page,
      }) => {
        await open(page, id);
        const { violations } = await new AxeBuilder({ page })
          .include('#storybook-root')
          .withRules(['color-contrast'])
          .analyze();
        expect(violations).toEqual([]);
      });
    }

    for (const id of modalStories) {
      test(`axe reports no color-contrast violation in the open modal: ${id}`, async ({
        page,
      }) => {
        await open(page, id);
        await page.locator('[data-test="open"]').click();
        await page.locator('[role="dialog"]').waitFor();
        // The buttons fade from their unstyled colours; measure the settled ones.
        await page
          .locator('.cdk-overlay-container')
          .evaluate((overlay) =>
            Promise.all(
              overlay
                .getAnimations({ subtree: true })
                .map((animation) => animation.finished),
            ),
          );
        const { violations } = await new AxeBuilder({ page })
          .include('.cdk-overlay-container')
          .withRules(['color-contrast'])
          .analyze();
        expect(violations).toEqual([]);
      });
    }

    for (const id of paletteStories) {
      test(`axe reports no violation in the open command palette: ${id}`, async ({
        page,
      }) => {
        await open(page, id);
        await page.locator('[data-test="open"]').click();
        await page.locator('[role="dialog"]').waitFor();
        const { violations } = await new AxeBuilder({ page })
          .include('.cdk-overlay-container')
          .withTags(['wcag2a', 'wcag2aa'])
          .analyze();
        expect(violations).toEqual([]);
      });
    }

    test('axe reports no violation with the tooltip shown', async ({
      page,
    }) => {
      await open(page, tooltipStory);
      await page.keyboard.press('Tab');
      await page.locator('rnf-tooltip-panel').waitFor();
      const { violations } = await new AxeBuilder({ page })
        .include('#storybook-root')
        .include('.cdk-overlay-container')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('axe reports no violation in the time range', async ({ page }) => {
      await open(page, timeRangeStory);
      const { violations } = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('axe reports no violation in the slider', async ({ page }) => {
      await open(page, sliderStory);
      const { violations } = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('axe reports no violation in the segmented control', async ({
      page,
    }) => {
      for (const id of segmentedControlStories) {
        await open(page, id);
        const { violations } = await new AxeBuilder({ page })
          .include('#storybook-root')
          .withTags(['wcag2a', 'wcag2aa'])
          .analyze();
        expect(violations, id).toEqual([]);
      }
    });

    test('axe reports no violation in the open menu', async ({ page }) => {
      await open(page, menuStory);
      await page.getByRole('button', { name: 'Account', exact: true }).click();
      await page.locator('[role="menu"]').waitFor();
      const { violations } = await new AxeBuilder({ page })
        .include('.cdk-overlay-container')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('axe reports no violation in the open single-choice menu', async ({
      page,
    }) => {
      await open(page, 'components-menu--single-choice');
      await page.getByRole('button', { name: 'Missing', exact: true }).click();
      await page.locator('[role="menu"]').waitFor();
      const { violations } = await new AxeBuilder({ page })
        .include('.cdk-overlay-container')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('axe reports no violation in the open popover', async ({ page }) => {
      await open(page, popoverStory);
      await page.getByRole('button', { name: 'Filters', exact: true }).click();
      await page.getByRole('dialog', { name: 'Filters' }).waitFor();
      const { violations } = await new AxeBuilder({ page })
        .include('.cdk-overlay-container')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('the command palette runs a command from the keyboard', async ({
      page,
    }) => {
      await open(page, paletteStories[0]);
      await page.locator('[data-test="open"]').focus();
      await page.keyboard.press('ControlOrMeta+k');
      await page.locator('[role="dialog"]').waitFor();
      await page.keyboard.type('sett');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(page.locator('[role="dialog"]')).toHaveCount(0);
      await expect(page.locator('[data-test="ran"]')).toHaveText('Settings');
      await expect(page.locator('[data-test="open"]')).toBeFocused();
    });

    test('the command palette fills a narrow viewport', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      await open(page, paletteStories[0]);
      await page.locator('[data-test="open"]').click();
      const box = await page.locator('[role="dialog"]').boundingBox();
      expect(box?.width).toBe(360);
      expect(box?.height).toBe(640);
    });

    test('every field control has a label', async ({ page }) => {
      for (const id of fieldStories) {
        await open(page, id);
        const { violations } = await new AxeBuilder({ page })
          .include('#storybook-root')
          .withRules(['color-contrast', 'label'])
          .analyze();
        expect(violations).toEqual([]);
      }
    });

    test('axe reports no violation in the open autocomplete', async ({
      page,
    }) => {
      await open(page, autocompleteStory);
      await page.locator('input[role="combobox"]').fill('r');
      await page.locator('[role="listbox"]').waitFor();
      const { violations } = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('axe reports no violation in the chips input', async ({ page }) => {
      await open(page, chipsStory);
      const { violations } = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('the chips input adds chips from the keyboard', async ({ page }) => {
      await open(page, chipsStory);
      const input = page.locator('input[role="combobox"]');
      await input.focus();
      await page.keyboard.type('a');
      await page.keyboard.press('Enter');
      const texts = page.locator('.rnf-chip-text');
      await expect(texts).toHaveCount(3);
      await expect(input).toHaveValue('');
      await page.keyboard.type('b');
      await page.keyboard.press(',');
      await expect(texts).toHaveCount(4);
      await expect(texts.nth(2)).toHaveText('a');
      await expect(texts.nth(3)).toHaveText('b');
    });

    test('axe reports no violation in the toolbar', async ({ page }) => {
      await open(page, toolbarStory);
      const { violations } = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('the toolbar moves focus from the keyboard', async ({ page }) => {
      await open(page, toolbarStory);
      const items = page.locator('rnf-toolbar button');
      await page.keyboard.press('Tab');
      await expect(items.nth(0)).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await expect(items.nth(2)).toBeFocused();
      await page.keyboard.press('End');
      await expect(items.nth(3)).toBeFocused();
      await page.keyboard.press('Home');
      await expect(items.nth(0)).toBeFocused();
      await expect(items.nth(0)).toHaveAttribute('tabindex', '0');
      await expect(items.nth(3)).toHaveAttribute('tabindex', '-1');
      // The story has nothing after the toolbar, so add a stop for Tab to land on.
      await page.evaluate(() => {
        const after = document.createElement('button');
        after.id = 'after-toolbar';
        after.textContent = 'After';
        document.querySelector('rnf-toolbar')?.after(after);
      });
      await page.keyboard.press('Tab');
      await expect(page.locator('#after-toolbar')).toBeFocused();
    });

    test('axe reports no violation in the selection chip', async ({ page }) => {
      await open(page, selectionChipStory);
      const { violations } = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('axe reports no violation in the file drop', async ({ page }) => {
      await open(page, fileDropStory);
      const { violations } = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('axe reports no violation in the theme toggle', async ({ page }) => {
      await open(page, themeToggleStory);
      const { violations } = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('axe reports no violation in the tabs', async ({ page }) => {
      await open(page, tabsStory);
      const { violations } = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('ArrowRight selects the next tab and shows its panel', async ({
      page,
    }) => {
      await open(page, tabsStory);
      const tabs = page.locator('[role="tab"]');
      await tabs.nth(0).focus();
      await expect(page.locator('[role="tabpanel"]:visible')).toHaveText(
        'Tags panel',
      );
      await page.keyboard.press('ArrowRight');
      await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
      await expect(tabs.nth(1)).toBeFocused();
      await expect(page.locator('[role="tabpanel"]:visible')).toHaveText(
        'Checks panel',
      );
    });

    test('axe reports no violation in the disabled tabs', async ({ page }) => {
      await open(page, tabsDisabledStory);
      const { violations } = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('a disabled tab is reachable but not selected', async ({ page }) => {
      await open(page, tabsDisabledStory);
      const tabs = page.locator('[role="tab"]');
      await tabs.nth(0).focus();
      await page.keyboard.press('ArrowRight');
      await expect(tabs.nth(1)).toBeFocused();
      await expect(tabs.nth(1)).toHaveAttribute('aria-disabled', 'true');
      await expect(page.locator('[role="tabpanel"]:visible')).toHaveText(
        'Tags panel',
      );
      await page.keyboard.press('ArrowRight');
      await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
    });

    test('axe reports no violation in the tri-state field', async ({
      page,
    }) => {
      await open(page, triStateStory);
      const { violations } = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('each badge tone resolves to its token', async ({ page }) => {
      await open(page, 'components-statusbadge--tones');
      const pairs = await page.evaluate(() => {
        const root = getComputedStyle(document.documentElement);
        return Array.from(
          document.querySelectorAll<HTMLElement>('rnf-status-badge'),
        ).map((el) => ({
          tone: el.dataset['tone'] ?? '',
          actual: getComputedStyle(el).getPropertyValue('--rnf-tone').trim(),
          expected: root.getPropertyValue(`--rnf-${el.dataset['tone']}`).trim(),
        }));
      });
      expect(new Set(pairs.map((p) => p.tone)).size).toBe(6);
      for (const { tone, actual, expected } of pairs) {
        expect(expected, tone).not.toBe('');
        expect(actual, tone).toBe(expected);
      }
    });

    test('the autocomplete picks an option from the keyboard', async ({
      page,
    }) => {
      await open(page, autocompleteStory);
      const input = page.locator('input[role="combobox"]');
      await input.fill('r');
      await page.locator('[role="listbox"]').waitFor();
      // Nothing is highlighted on open, so ArrowDown reaches the first option.
      await page.keyboard.press('ArrowDown');
      await expect(
        page.locator('[role="option"][data-highlighted="true"]'),
      ).toHaveCount(1);
      await page.keyboard.press('Enter');
      await expect(input).toHaveValue('rock');
    });

    test('every progress bar has an accessible name', async ({ page }) => {
      await open(page, progressStories[0]);
      const { violations } = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withRules(['aria-progressbar-name'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('axe reports no color-contrast violation in the toasts', async ({
      page,
    }) => {
      await open(page, 'components-toasts--tones');
      await page.locator('[data-test="open"]').click();
      await expect(page.locator('.rnf-toast')).toHaveCount(6);
      const { violations } = await new AxeBuilder({ page })
        .include('rnf-toast-stack')
        .withRules(['color-contrast'])
        .analyze();
      expect(violations).toEqual([]);
    });

    test('border-strong and focus reach 3:1 on every surface', async ({
      page,
    }) => {
      await open(page, tokensStory);
      const swatches = page.locator('[data-kind="line"]');
      await expect(swatches).toHaveCount(6);
      const pairs = await swatches.evaluateAll((els) =>
        els.map((el) => ({
          fg: el.getAttribute('data-fg'),
          bg: el.getAttribute('data-bg'),
          fgColour: getComputedStyle(el).backgroundColor,
          bgColour: getComputedStyle(el.parentElement as Element)
            .backgroundColor,
        })),
      );
      for (const pair of pairs) {
        const ratio = contrast(pair.fgColour, pair.bgColour);
        console.log(
          `${colorScheme} ${pair.fg} ${pair.fgColour} on ${pair.bg} ${pair.bgColour}: ${ratio.toFixed(2)}`,
        );
        expect(ratio, `${pair.fg} on ${pair.bg}`).toBeGreaterThanOrEqual(3);
      }
    });
  });
}

test.describe('scoped color-scheme', () => {
  test.use({ colorScheme: 'light' });

  test('a dark container switches its tokens and its button, nothing outside', async ({
    page,
  }) => {
    await open(page, 'components-button--default');
    const result = await page.evaluate(() => {
      const button = document.querySelector('button[rnfButton]') as HTMLElement;
      const probe = (parent: Element): { surface: string; button: string } => {
        const child = document.createElement('div');
        child.style.backgroundColor = 'var(--rnf-surface-0)';
        parent.append(child);
        const surface = getComputedStyle(child).backgroundColor;
        child.remove();
        const inner = parent.querySelector('button') as HTMLElement;
        return { surface, button: getComputedStyle(inner).backgroundColor };
      };
      const make = (scheme: string): HTMLElement => {
        const box = document.createElement('div');
        box.style.colorScheme = scheme;
        box.append(button.cloneNode(true));
        document.body.append(box);
        return box;
      };
      return {
        light: probe(make('light')),
        dark: probe(make('dark')),
        outside: probe(button.parentElement as Element),
      };
    });
    expect(result.dark.surface).not.toBe(result.light.surface);
    expect(result.dark.button).not.toBe(result.light.button);
    expect(result.outside.surface).toBe(result.light.surface);
  });
});

test.describe('forced colors', () => {
  // `test.use({ forcedColors })` did not take effect in Playwright 1.61.1 here
  // (matchMedia stayed false), so the emulation is set on the page.
  test.beforeEach(({ page }) => page.emulateMedia({ forcedColors: 'active' }));

  test('every variant has a border and a focused button an outline', async ({
    page,
  }) => {
    await open(page, 'components-button--buttons');
    const buttons = page.locator('button[rnfButton]');
    const variants = await buttons.evaluateAll((els) =>
      els.map((el) => ({
        variant: el.getAttribute('data-variant'),
        border: getComputedStyle(el).borderTopColor,
      })),
    );
    expect(new Set(variants.map((v) => v.variant)).size).toBe(5);
    for (const { variant, border } of variants) {
      expect(border, variant ?? '').not.toBe('rgba(0, 0, 0, 0)');
      expect(border, variant ?? '').not.toBe('transparent');
    }
    await page.keyboard.press('Tab');
    const outline = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement as Element);
      return {
        style: style.outlineStyle,
        width: parseFloat(style.outlineWidth),
      };
    });
    expect(outline.style).not.toBe('none');
    expect(outline.width).toBeGreaterThan(0);
  });
});

test.describe('reduced motion', () => {
  // As for forced colors: `test.use({ reducedMotion })` did not take effect.
  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

  test('a button transition lasts at most 0.01s', async ({ page }) => {
    await open(page, 'components-button--default');
    const durations = await page
      .locator('button[rnfButton]')
      .evaluate((el) => getComputedStyle(el).transitionDuration);
    for (const part of durations.split(',')) {
      expect(parseFloat(part)).toBeLessThanOrEqual(0.01);
    }
  });
});

test.describe('keyboard', () => {
  test('Tab reaches a button; Enter and Space activate it', async ({
    page,
  }) => {
    await open(page, 'components-button--default');
    await page.evaluate(() => {
      const w = window as unknown as { clicks: number };
      w.clicks = 0;
      document
        .querySelector('button[rnfButton]')
        ?.addEventListener('click', () => w.clicks++);
    });
    await page.keyboard.press('Tab');
    await expect(page.locator('button[rnfButton]')).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    expect(
      await page.evaluate(
        () => (window as unknown as { clicks: number }).clicks,
      ),
    ).toBe(2);
  });

  test('Tab reaches an enabled link; Enter follows it', async ({ page }) => {
    await open(page, 'components-button--links');
    await page.evaluate(() => {
      const w = window as unknown as { follows: number; prevented: boolean };
      w.follows = 0;
      document.addEventListener('click', (event) => {
        if ((event.target as Element).closest('a[rnfButton]')) {
          w.follows++;
          w.prevented = event.defaultPrevented === false;
          event.preventDefault();
        }
      });
    });
    await page.keyboard.press('Tab');
    await expect(page.locator('a[rnfButton]').first()).toBeFocused();
    await page.keyboard.press('Enter');
    expect(
      await page.evaluate(
        () => (window as unknown as { follows: number }).follows,
      ),
    ).toBe(1);
  });

  test('Tab skips a disabled link', async ({ page }) => {
    await open(page, 'components-button--links-disabled');
    expect(await page.locator('a[rnfButton]').count()).toBeGreaterThan(0);
    await page.keyboard.press('Tab');
    expect(
      await page.evaluate(
        () => document.activeElement?.closest('a[rnfButton]') ?? null,
      ),
    ).toBeNull();
  });
});

test.describe('progress bar in forced colors', () => {
  test.use({ forcedColors: 'active' });

  test('the track opts out of forced colour adjustment', async ({ page }) => {
    await open(page, progressStories[0]);
    const adjust = await page
      .locator('.rnf-progress')
      .first()
      .evaluate((el) => getComputedStyle(el).forcedColorAdjust);
    expect(adjust).toBe('none');
  });
});

test.describe('page skeleton without reduced motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('no line animates or transitions', async ({ page }) => {
    await open(page, skeletonStories[0]);
    const styles = await page.locator('.rnf-skeleton-line').evaluateAll((els) =>
      els.map((el) => {
        const style = getComputedStyle(el);
        return {
          animation: style.animationName,
          transition: style.transitionDuration,
        };
      }),
    );
    expect(styles.length).toBeGreaterThan(0);
    for (const style of styles) {
      expect(style.animation).toBe('none');
      expect(style.transition).toBe('0s');
    }
  });
});
