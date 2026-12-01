import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';

test.describe('calmer first visit and demo exit', () => {
  test.setTimeout(90000);

  test('/install redirects to /', async ({ page }) => {
    await page.goto('/install');
    await expect(page).toHaveURL(/\/$/);
  });

  test('signed out on / shows no install banner, no Zora, and the price up front', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText(/\$10\/month/).first()).toBeVisible({ timeout: 30000 });
    await expect(page.getByRole('link', { name: 'See pricing' })).toHaveAttribute('href', '/pricing');
    // Hold for 5 seconds, past the old 3s install banner and 1.5s Zora timers.
    await page.waitForTimeout(5000);
    await expect(page.getByText(/Install Zero Hero/)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Open chat assistant' })).toHaveCount(0);
    await expect(page.getByText("Hi, I'm Zora")).toHaveCount(0);
  });

  test('Exit demo returns to / and clears sample data; bar visible at 375px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await seedDemoData(page);
    await page.goto('/dashboard');
    const bar = page.getByRole('region', { name: 'Demo mode' });
    await expect(bar).toBeVisible({ timeout: 30000 });
    await expect(bar.getByText("You're exploring sample data.")).toBeVisible();
    await bar.getByRole('button', { name: 'Exit demo' }).click();
    await expect(page).toHaveURL(/\/$/);
    const demoKeys = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('demo-hero-00000000_')));
    expect(demoKeys).toEqual([]);
    await page.goto('/dashboard');
    await expect(page.locator('#root')).not.toBeEmpty();
    await expect(page.getByRole('region', { name: 'Demo mode' })).toHaveCount(0);
    await expect(page.getByText('Chase Freedom')).toHaveCount(0);
  });
});
