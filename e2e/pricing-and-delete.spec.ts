import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';
import { waitForFonts } from './fixtures/layout.fixture';

test.setTimeout(90_000);

test('removing a debt asks first, and cancelling keeps it', async ({ page }) => {
  await seedDemoData(page);
  await page.goto('/debts');
  await expect(page).toHaveURL(/\/debts/);
  await page.waitForTimeout(1200);

  const debtCount = () =>
    page.evaluate(() => {
      const key = Object.keys(localStorage).find((k) => k.endsWith('_debts'));
      return key ? (JSON.parse(localStorage.getItem(key) || '[]') as unknown[]).length : -1;
    });

  const before = await debtCount();
  expect(before, 'demo data should provide several debts to delete').toBeGreaterThan(1);

  const remove = page.getByRole('button', { name: /^Remove / }).first();
  await remove.click();

  // The click must not have deleted anything yet. This used to be a one-click
  // destroy with no dialog and no undo, while clearing data elsewhere in the
  // app needs a checkbox, typing DELETE and an emailed code.
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  expect(await debtCount(), 'nothing may be deleted before confirming').toBe(before);

  await dialog.getByRole('button', { name: /keep it/i }).click();
  await page.waitForTimeout(500);
  expect(await debtCount(), 'cancelling must keep the debt').toBe(before);

  await remove.click();
  await page.getByRole('alertdialog').getByRole('button', { name: /remove debt/i }).click();
  await page.waitForTimeout(800);
  expect(await debtCount(), 'confirming removes exactly one').toBe(before - 1);
});

test('the onboarding annual badge matches the price table', async ({ page }) => {
  // ?canceled=true opens onboarding on step 5, the pricing step
  // (useOnboardingState.ts:81).
  for (const width of [1280, 393, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/onboarding?canceled=true');
    await page.waitForTimeout(1000);

    const body = await page.locator('body').innerText();
    // $10/month x 12 = $120 against $99/year. The badge was hardcoded "-$10"
    // while /pricing said "Save $21" -- understating the saving to someone
    // deciding whether to pay.
    expect(body, `stale hardcoded -$10 at ${width}px`).not.toMatch(/-\$10\b/);
    expect(body, `real saving missing at ${width}px`).toMatch(/Save \$21/);

    // Overlap is a measurement; fallback-font metrics would change it.
    await waitForFonts(page);
    const badge = await page.locator('span:has-text("Save $21")').first().boundingBox();
    const annual = await page.getByRole('button', { name: /^Annual$/ }).first().boundingBox();
    const overlaps =
      badge && annual &&
      !(badge.x + badge.width <= annual.x || annual.x + annual.width <= badge.x ||
        badge.y + badge.height <= annual.y || annual.y + annual.height <= badge.y);
    expect(overlaps, `badge overlaps the Annual toggle at ${width}px`).toBe(false);
  }
  // Note: /onboarding overflows horizontally at 320px (368 > 320). That is
  // pre-existing on main, unrelated to the badge, and is not asserted here.
});
