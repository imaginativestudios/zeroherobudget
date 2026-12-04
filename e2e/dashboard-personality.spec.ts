import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';

test.setTimeout(90000);

test('demo welcome card leads with the debt-free date and Zoe explains the next priority', async ({ page }) => {
  await seedDemoData(page);
  await page.evaluate(() => {
    localStorage.setItem('zora_opened', 'true');
    localStorage.setItem('zora_intro_dismissed', 'true');
  });
  await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  const hero = page.getByTestId('hero-debt-free-date');
  await expect(hero).toBeVisible();
  await expect(hero.locator('.sr-only')).toHaveText(/^Debt-free by [A-Z][a-z]+ \d{4}, 25 months away$/);
  const zoe = page.getByTestId('zoe-priority-reason');
  await expect(zoe).toContainText('Zoe');
  await expect(zoe.getByRole('link', { name: 'Change plan', exact: true })).toHaveAttribute('href', '/debts');

  // A plain visit records milestones already reached without any confetti.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('demo-hero-00000000_celebrated-milestones'))).not.toBeNull();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('hero-debt-free-date')).toBeVisible();
  await expect(page.locator('body > canvas')).toHaveCount(0);
});

test('a milestone can only be claimed once per account', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const { claimMilestone, readMilestones } = await import(/* @vite-ignore */ '/src/lib/celebrate.ts');
    localStorage.removeItem('acct-1_celebrated-milestones');
    const first = claimMilestone('acct-1', 'first-budget');
    const second = claimMilestone('acct-1', 'first-budget');
    const other = claimMilestone('acct-2', 'first-budget');
    return { first, second, other, stored: readMilestones('acct-1') };
  });
  expect(result).toEqual({ first: true, second: false, other: true, stored: ['first-budget'] });
});
