import { test, expect, type Page } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';

const USER_ID = '00000000-0000-4000-8000-0000000000b1';

async function signInFreshUser(page: Page) {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const user = { id: USER_ID, aud: 'authenticated', role: 'authenticated', email: 'fresh@example.com', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER_ID, exp, role: 'authenticated', aud: 'authenticated' })}.sig`;
  const session = { access_token: token, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'refresh', user };
  await page.route(/\/auth\/v1\/user/, (r) => r.fulfill({ json: user }));
  await page.route(/\/rest\/v1\//, (r) => r.fulfill({ json: [] }));
  await page.route(/\/functions\/v1\//, (r) => r.fulfill({ json: {} }));
  await page.addInitScript(([s, id]) => {
    if (sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    localStorage.clear();
    localStorage.setItem('sb-ukpejgrghpewwdfztryg-auth-token', s);
    localStorage.setItem(`${id}_onboarding_completed`, 'true');
    localStorage.setItem('zora_opened', 'true');
    localStorage.setItem('zora_intro_dismissed', 'true');
  }, [JSON.stringify(session), USER_ID]);
}

test.describe('budget income entry', () => {
  test.setTimeout(90000);

  test('new signed-in user starts at $0 and Income lines drive leftover and dashboard', async ({ page }) => {
    await signInFreshUser(page);
    await page.goto('/budgets');
    await expect(page.getByText('Planned Leftover: $0', { exact: false })).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('$5,000')).toHaveCount(0);

    const salary = page.getByRole('textbox', { name: 'Planned amount for Salary / Wages' });
    await salary.click();
    await salary.pressSequentially('4000');
    await expect(salary).toHaveValue('4000');
    await expect(page.getByText(/Planned Leftover: \$4,000/)).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();

    await page.goto('/dashboard');
    // Target the income figure's own edit link. Since the dashboard card title
    // became sentence case ("Monthly income"), the card's report link shares the
    // "Monthly income $4,000" prefix, so the shorter pattern matched both.
    await expect(page.getByRole('link', { name: /^Monthly income \$4,000, edit/ })).toBeVisible({ timeout: 30000 });
  });

  test('typing into a 0 field never keeps a leading zero', async ({ page }) => {
    await signInFreshUser(page);
    await page.goto('/budgets');
    const field = page.getByRole('textbox', { name: 'Planned amount for Salary / Wages' });
    await expect(field).toHaveValue('', { timeout: 30000 });
    await expect(field).toHaveAttribute('placeholder', '0');
    await field.click();
    await field.pressSequentially('045');
    await expect(field).toHaveValue('45');
  });

  test('demo still shows $5,800 income', async ({ page }) => {
    await seedDemoData(page);
    await page.goto('/dashboard');
    await expect(page.getByRole('button', { name: /Monthly income/i }).or(page.getByText('$5,800').first())).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('$5,800').first()).toBeVisible();
  });
});

test.describe('budget page at 320px', () => {
  test.use({ viewport: { width: 320, height: 800 } });

  test('has no horizontal overflow', async ({ page }) => {
    await signInFreshUser(page);
    await page.goto('/budgets');
    await expect(page.getByRole('button', { name: 'Add item' }).first()).toBeVisible({ timeout: 30000 });
    const offenders = await page.evaluate(() => {
      const w = window.innerWidth;
      return Array.from(document.querySelectorAll('body *'))
        .filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > w + 1; })
        .slice(0, 8)
        .map((e) => `${e.tagName}.${String((e as HTMLElement).className).slice(0, 80)}`);
    });
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(scrollWidth, `overflowing: ${offenders.join(' | ')}`).toBeLessThanOrEqual(innerWidth);
  });
});
