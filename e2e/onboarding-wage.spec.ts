import { test, expect } from '@playwright/test';

test('demo onboarding saves wage at ceremony then loads sample data', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/onboarding?demo=true');
  await page.getByRole('radio', { name: 'Hourly', exact: true }).check();
  await page.locator('#hourly-wage').fill('37');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /See My Payoff Timeline/i }).click();
  await page.getByRole('button', { name: 'Continue to Demo', exact: true }).click();

  const readProfile = () => page.evaluate(() => {
    const key = Object.keys(localStorage).find(key => key.endsWith('_bdt_hero_profile'));
    return key ? JSON.parse(localStorage.getItem(key) ?? '{}') : null;
  });
  await expect.poll(async () => (await readProfile())?.hourly_wage).toBe(37);
  await page.getByRole('button', { name: 'Go to Dashboard', exact: true }).click();
  // Demo entry deliberately loads sample data rather than creating an account.
  await expect(page).toHaveURL(/\/dashboard/);
  await page.reload();
  // Demo entry clears the setup profile; it is not a free-account signup.
  // A removed profile and one with no wage are equivalent: the wage must not persist.
  await expect.poll(async () => (await readProfile())?.hourly_wage ?? null).toBeNull();
});
test('yearly salary converts to an hourly rate over 2080 hours', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/onboarding?demo=true');
  await expect(page.getByRole('radio', { name: 'Yearly salary', exact: true })).toBeChecked();
  await page.locator('#annual-salary').fill('62400');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /See My Payoff Timeline/i }).click();
  await expect(page.getByText('$62,400 a year').first()).toBeVisible();
  await page.getByRole('button', { name: 'Continue to Demo', exact: true }).click();

  const readProfile = () => page.evaluate(() => {
    const key = Object.keys(localStorage).find(key => key.endsWith('_bdt_hero_profile'));
    return key ? JSON.parse(localStorage.getItem(key) ?? '{}') : null;
  });
  await expect.poll(async () => (await readProfile())?.hourly_wage).toBe(30);
  const profile = await readProfile();
  expect(profile.pay_type).toBe('salary');
  expect(profile.annual_salary).toBe(62400);
  await expect(page.getByText('$62,400 a year')).toBeVisible();
});
