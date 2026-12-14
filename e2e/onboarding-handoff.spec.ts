import { test, expect } from '@playwright/test';
import { applyPendingOnboarding, stageOnboarding } from '../src/lib/onboardingHandoff';

test('free signup preserves wage, debt and savings target in only its account', () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
  // safeStorage reads window.localStorage, so this Node-run test stubs both.
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: storage } });
  try {
    stageOnboarding('new-account', { hourlyWage: 37, debtName: 'Visa', debtBalance: 1200, debtApr: 20, debtMinPayment: 35, moatTarget: 2000 }, true);
    applyPendingOnboarding('other-account');
    expect(values.has('other-account_bdt_hero_profile')).toBe(false);
    applyPendingOnboarding('new-account');
    const profile = JSON.parse(values.get('new-account_bdt_hero_profile') ?? '{}');
    expect(profile.hourly_wage).toBe(37);
    expect(profile.onboarding_completed).toBe(true);
    expect(profile.trial_started).toBe(false);
    expect(profile.moat_target).toBe(2000);
    const debts = JSON.parse(values.get('new-account_debts') ?? '[]');
    expect(debts).toHaveLength(1);
    expect(debts[0]).toMatchObject({ user_id: 'new-account', name: 'Visa', balance: 1200, interest_rate: 20, minimum_payment: 35 });
    applyPendingOnboarding('new-account');
    expect(JSON.parse(values.get('new-account_debts') ?? '[]')).toHaveLength(1);
    expect(values.has('new-account_pending_onboarding')).toBe(false);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else Reflect.deleteProperty(globalThis, 'localStorage');
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('calculator debts and extra payment are saved once, with stable ids', () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: storage, sessionStorage: storage } });
  try {
    values.set('zh_calculator_handoff', '{"debts":[]}');
    stageOnboarding('calc-account', {
      debtName: 'Card A', debtBalance: 1000, debtApr: 12, debtMinPayment: 40,
      additionalDebts: [{ name: 'Card B', balance: 3000, apr: 24, minimumPayment: 90 }],
      planExtra: 100,
    }, true);
    // Staging the account draft clears the browser-session copy.
    expect(values.has('zh_calculator_handoff')).toBe(false);
    applyPendingOnboarding('calc-account');
    applyPendingOnboarding('calc-account');
    const debts = JSON.parse(values.get('calc-account_debts') ?? '[]');
    expect(debts.map((d: { name: string }) => d.name)).toEqual(['Card A', 'Card B']);
    expect(debts[1]).toMatchObject({ balance: 3000, interest_rate: 24, minimum_payment: 90 });
    expect(JSON.parse(values.get('calc-account_bdt_plan_extra') ?? '0')).toBe(100);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else Reflect.deleteProperty(globalThis, 'localStorage');
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('Save your plan free carries calculator entries into onboarding and the new account', async ({ page }) => {
  test.setTimeout(90000);
  const outgoing: string[] = [];
  page.on('request', request => { if (request.method() !== 'GET') outgoing.push(`${request.url()} ${request.postData() ?? ''}`); });

  await page.goto('/debt-payoff-calculator');
  // Third row stays blank and must be skipped.
  await page.getByRole('button', { name: 'Add debt', exact: true }).click();
  const debts = [
    { name: 'Card A', balance: '1000', apr: '12', min: '40' },
    { name: 'Card B', balance: '3000', apr: '24', min: '90' },
  ];
  for (const [index, debt] of debts.entries()) {
    const row = page.locator('fieldset').nth(index);
    await row.getByLabel('Name', { exact: true }).fill(debt.name);
    await row.getByLabel('Balance', { exact: true }).fill(debt.balance);
    await row.getByLabel('Interest rate (APR)', { exact: true }).fill(debt.apr);
    await row.getByLabel('Minimum payment', { exact: true }).fill(debt.min);
  }
  await page.getByLabel('Extra monthly payment', { exact: true }).fill('100');
  await page.getByLabel('Hourly pay (optional)', { exact: true }).fill('30');
  await page.getByRole('button', { name: 'Compare payoff plans' }).click();
  await page.getByRole('link', { name: 'Save your plan free' }).click();
  await expect(page).toHaveURL(/\/onboarding$/);

  // Kept in this browser tab only, with nothing sent anywhere.
  const stored = await page.evaluate(() => JSON.parse(sessionStorage.getItem('zh_calculator_handoff') ?? 'null'));
  expect(stored.debts).toEqual([
    { name: 'Card A', balance: 1000, apr: 12, minimumPayment: 40 },
    { name: 'Card B', balance: 3000, apr: 24, minimumPayment: 90 },
  ]);
  expect(stored.extraPayment).toBe(100);
  expect(stored.hourlyPay).toBe(30);
  expect(outgoing.filter(entry => /Card A|Card B/.test(entry))).toEqual([]);

  // Step 1: hourly pay is pre-filled.
  await expect(page.getByRole('radio', { name: 'Hourly', exact: true })).toBeChecked();
  await expect(page.locator('#hourly-wage')).toHaveValue('30');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();

  // Step 2: the first debt fills the form; the rest are named in the note.
  await expect(page.locator('#debt-name')).toHaveValue('Card A');
  await expect(page.locator('#debt-balance')).toHaveValue('1000');
  await expect(page.locator('#debt-apr')).toHaveValue('12');
  await expect(page.locator('#debt-min-payment')).toHaveValue('40');
  await expect(page.getByTestId('calculator-handoff-note')).toHaveText(
    'We filled this in from the calculator. Your other debt (Card B) will be saved with your plan. So will your extra $100 a month.',
  );
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /See My Payoff Timeline/i }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  expect(outgoing.filter(entry => /Card A|Card B/.test(entry))).toEqual([]);

  await page.getByRole('button', { name: 'Continue with a Free Account', exact: true }).click();
  const user = { id: '00000000-0000-4000-8000-000000000041', email: 'calculator@example.com', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
  await page.route('**/*.supabase.co/**', async route => {
    const url = route.request().url();
    if (url.includes('/auth/v1/signup')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'mock-onboarding-token', token_type: 'bearer', expires_in: 3600, refresh_token: 'mock-refresh-token', user }) });
    } else if (url.includes('/auth/v1/user')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(user) });
    } else if (url.includes('/functions/v1/')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ subscribed: false }) });
    } else {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    }
  });
  await page.getByLabel('First Name', { exact: true }).fill('Test');
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('TestPassword123!');
  await page.getByRole('button', { name: 'Create Account', exact: true }).click();
  await expect(page).toHaveURL(/dashboard/);

  const saved = await page.evaluate(id => ({
    debts: JSON.parse(localStorage.getItem(`${id}_debts`) ?? '[]'),
    extra: JSON.parse(localStorage.getItem(`${id}_bdt_plan_extra`) ?? '0'),
    profile: JSON.parse(localStorage.getItem(`${id}_bdt_hero_profile`) ?? '{}'),
    handoff: sessionStorage.getItem('zh_calculator_handoff'),
  }), user.id);
  expect(saved.debts.map((d: { name: string }) => d.name)).toEqual(['Card A', 'Card B']);
  expect(saved.extra).toBe(100);
  expect(saved.profile.hourly_wage).toBe(30);
  // Cleared once onboarding saved.
  expect(saved.handoff).toBeNull();
});
