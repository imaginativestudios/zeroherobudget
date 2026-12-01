import { test, expect, type Page } from '@playwright/test';

const USER_ID = '00000000-0000-4000-8000-0000000000c2';

async function signInFreshUser(page: Page) {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const user = { id: USER_ID, aud: 'authenticated', role: 'authenticated', email: 'checklist@example.com', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER_ID, exp, role: 'authenticated', aud: 'authenticated' })}.sig`;
  const session = { access_token: token, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'refresh', user };
  await page.route(/\/auth\/v1\/user/, (r) => r.fulfill({ json: user }));
  await page.route(/\/rest\/v1\//, (r) => r.fulfill({ json: [] }));
  await page.route(/\/functions\/v1\//, (r) => r.fulfill({ json: {} }));
  await page.addInitScript(([s]) => {
    if (sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    localStorage.clear();
    localStorage.setItem('sb-ukpejgrghpewwdfztryg-auth-token', s);
    localStorage.setItem('zora_opened', 'true');
    localStorage.setItem('zora_intro_dismissed', 'true');
  }, [JSON.stringify(session)]);
}

const amount = (page: Page, name: string) =>
  page.getByRole('textbox', { name: `Planned amount for ${name}`, exact: true });

test.describe('Getting Started checklist', () => {
  test.setTimeout(120000);

  test('empty dashboard offers guided setup when onboarding is not completed', async ({ page }) => {
    await signInFreshUser(page);
    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: 'Start guided setup' })).toHaveAttribute('href', '/onboarding', { timeout: 30000 });
    await expect(page.getByText('About 5 minutes')).toBeVisible();
  });

  test('budget task needs 3 amounts, checklist starts expanded, Back to checklist returns', async ({ page }) => {
    await signInFreshUser(page);
    // Opening /budgets seeds $0 lines; only income is entered here.
    await page.goto('/budgets');
    const salary = amount(page, 'Salary / Wages');
    await salary.click({ timeout: 30000 });
    await salary.pressSequentially('4000');
    await expect(page.getByText(/Planned Leftover: \$4,000/)).toBeVisible();

    await page.goto('/dashboard');
    const checklist = page.locator('#getting-started');
    // Expanded for a new user, and the budget task is still open (a link).
    const budgetTask = checklist.getByRole('link', { name: /Set up your budget/ });
    await expect(budgetTask).toBeVisible({ timeout: 30000 });
    await expect(checklist.getByRole('link', { name: /Set your income/ })).toHaveCount(0);

    // Open the task: the setup bar appears, then return.
    await budgetTask.click();
    await expect(page).toHaveURL(/\/budgets\?from=checklist&task=expense/);
    const bar = page.getByRole('region', { name: 'Setup progress' });
    await expect(bar.getByText('Set up your budget')).toBeVisible();

    // Fill three expense amounts.
    for (const name of ['Rent / Mortgage', 'Electric', 'Internet']) {
      const f = amount(page, name);
      await f.click();
      await f.pressSequentially('100');
      await expect(f).toHaveValue('100');
    }

    await bar.getByRole('link', { name: 'Back to checklist' }).click();
    await expect(page).toHaveURL(/\/dashboard#getting-started$/);
    await expect(page.getByRole('region', { name: 'Setup progress' })).toHaveCount(0);
    await expect(checklist.getByText('Set up your budget')).toBeVisible();
    await expect(checklist.getByRole('link', { name: /Set up your budget/ })).toHaveCount(0);
  });
});
