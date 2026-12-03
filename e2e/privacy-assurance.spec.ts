import { test, expect, type Page } from '@playwright/test';

// Testers asked what happens to their financial information before they hand
// any of it over. These checks pin the plain-language answers to the exact
// wording the Privacy Policy already supports, so a future edit that quietly
// upgrades a promise (or drops one) fails here.

const USER_ID = '00000000-0000-4000-8000-0000000000d1';

const FOUR_POINTS = [
  'Your bank login stays with Plaid. We never see your bank username, password or full account numbers.',
  'Payments run through Stripe. We never see your full card number.',
  'Every connection is encrypted, and your synced data is locked to your account.',
  'We never sell your data. Your budgets and debts stay in your browser, and you can export or delete your data anytime.',
];

// A signed-in, subscribed session built the same way the checklist spec does:
// the token lives in localStorage, and every Supabase call is answered locally
// so no test can reach a real backend or a real Stripe account.
async function signInSubscribed(page: Page) {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const user = { id: USER_ID, aud: 'authenticated', role: 'authenticated', email: 'privacy@example.com', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER_ID, exp, role: 'authenticated', aud: 'authenticated' })}.sig`;
  const session = { access_token: token, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'refresh', user };

  await page.route(/\/auth\/v1\/user/, (r) => r.fulfill({ json: user }));
  await page.route(/\/rest\/v1\//, (r) => r.fulfill({ json: [] }));
  // Order matters: Playwright picks the MOST RECENTLY registered matching
  // route, so the catch-all goes first and check-subscription overrides it.
  await page.route(/\/functions\/v1\//, (r) => r.fulfill({ json: {} }));
  await page.route(/\/functions\/v1\/check-subscription/, (r) => r.fulfill({
    json: { subscribed: true, is_trialing: false, interval: 'monthly', amount: 10, subscription_end: null, trial_end: null },
  }));

  await page.addInitScript(([s]) => {
    if (sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    localStorage.clear();
    localStorage.setItem('sb-ukpejgrghpewwdfztryg-auth-token', s);
  }, [JSON.stringify(session)]);
}

async function reachOnboardingPricingStep(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/onboarding');

  // Step 1: hourly wage
  await page.getByRole('radio', { name: 'Hourly', exact: true }).check();
  await page.locator('#hourly-wage').fill('30');
  await page.getByRole('button', { name: /continue/i }).click();

  // Step 2: primary debt
  await page.locator('#debt-name').fill('Test Debt');
  await page.locator('#debt-balance').fill('1000');
  await page.locator('#debt-apr').fill('18.5');
  await page.locator('#debt-min-payment').fill('50');
  await page.getByRole('button', { name: /continue/i }).click();

  // Step 3: moat target, then the projection
  await page.getByText('$1,000').first().click();
  await page.getByRole('button', { name: /See My Payoff Timeline/i }).click();

  // Step 4: aha moment -> Step 5: plan choice. exact: true keeps this off the
  // "Continue with a Free Account" button that also exists on Step 5.
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Choose Your Plan')).toBeVisible({ timeout: 30000 });
}

test.describe('plain-language data protection copy', () => {
  test.setTimeout(120000);

  test('landing page states the four privacy points and links to the privacy page', async ({ page }) => {
    await page.goto('/');
    const heading = page.getByRole('heading', { name: 'Your data, handled with care' });
    // The section sits below the fold and animates in on scroll.
    await heading.scrollIntoViewIfNeeded();
    await expect(heading).toBeVisible({ timeout: 30000 });

    for (const line of FOUR_POINTS) {
      await expect(page.getByText(line, { exact: true })).toBeVisible();
    }

    const link = heading.locator('xpath=ancestor::section').getByRole('link', { name: /How we protect your data/ });
    await expect(link).toHaveAttribute('href', '/data-privacy');
    await link.click();
    await expect(page).toHaveURL(/\/data-privacy$/);
  });

  test('pricing trust badge says Encrypted connection, not 256-bit', async ({ page }) => {
    await page.goto('/pricing');
    const badge = page.getByText('Encrypted connection');
    await badge.scrollIntoViewIfNeeded();
    await expect(badge).toBeVisible({ timeout: 30000 });
    await expect(page.getByText(/256-bit/)).toHaveCount(0);
  });

  test('checkout success trust badge says Encrypted connection, not 256-bit', async ({ page }) => {
    await signInSubscribed(page);
    await page.goto('/checkout-success');
    const badge = page.getByText('Encrypted connection');
    await badge.scrollIntoViewIfNeeded();
    await expect(badge).toBeVisible({ timeout: 30000 });
    await expect(page.getByText(/256-bit/)).toHaveCount(0);
  });

  test('onboarding plan step reassures about Plaid and never selling data', async ({ page }) => {
    await reachOnboardingPricingStep(page);
    await expect(page.getByText('Your bank login stays with Plaid, and we never sell your data.')).toBeVisible();
    // The page footer has its own "Learn more" link to /privacy, so the check
    // is scoped to the step's content.
    const link = page.getByRole('main').getByRole('link', { name: 'Learn more' });
    await expect(link).toHaveAttribute('href', '/data-privacy');
  });
});
