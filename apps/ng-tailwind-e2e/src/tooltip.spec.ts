import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page, id: string): Promise<void> => {
  await page.goto(`/iframe.html?id=components-tooltip--${id}&viewMode=story`);
  await page.locator('#storybook-root button').first().waitFor();
};
const bubble = (page: Page) => page.locator('rnf-tooltip-panel');

test.describe('tooltip', () => {
  test('hover shows it after the delay', async ({ page }) => {
    await open(page, 'default');
    const button = page.getByRole('button', { name: 'Save' });
    await button.hover();
    await expect(bubble(page)).toBeVisible({ timeout: 1000 });
    const b = (await bubble(page).boundingBox())!;
    const t = (await button.boundingBox())!;
    expect(b.y + b.height).toBeLessThanOrEqual(t.y);
  });

  test('keyboard focus shows it, Escape hides it, focus stays', async ({
    page,
  }) => {
    await open(page, 'default');
    await page.keyboard.press('Tab');
    const button = page.getByRole('button', { name: 'Save' });
    await expect(button).toBeFocused();
    await expect(bubble(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(bubble(page)).toHaveCount(0);
    await expect(button).toBeFocused();
  });

  test('flips below at the top edge', async ({ page }) => {
    await open(page, 'edge');
    const button = page.getByRole('button', { name: 'Save' });
    await button.hover();
    await expect(bubble(page)).toBeVisible({ timeout: 1000 });
    const b = (await bubble(page).boundingBox())!;
    const t = (await button.boundingBox())!;
    expect(b.y).toBeGreaterThanOrEqual(t.y + t.height);
  });

  test('a disabled tab explains itself', async ({ page }) => {
    await open(page, 'disabled-tab');
    const tabs = page.locator('[role="tab"]');
    await tabs.nth(0).focus();
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(1)).toBeFocused();
    await expect(bubble(page)).toHaveText('Checks needs a saved item');
  });

  test('a disabled button explains itself and does nothing', async ({
    page,
  }) => {
    await open(page, 'disabled-button');
    await page.keyboard.press('Tab');
    const button = page.getByRole('button', { name: 'Save' });
    await expect(button).toBeFocused();
    await expect(bubble(page)).toHaveText('Nothing to save');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await expect(page.locator('output')).toHaveText('Clicks: 0');
  });
});
