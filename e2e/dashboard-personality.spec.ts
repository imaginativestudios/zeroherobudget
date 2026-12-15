import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';

test.setTimeout(90000);

test('demo welcome card leads with the debt-free date and Zoe explains the next priority', async ({ page }) => {
  await seedDemoData(page);
  await page.evaluate(() => {
    localStorage.setItem('zora_opened', 'true');
    localStorage.setItem('zora_intro_dismissed', 'true');
    const key = 'demo-hero-00000000_bdt_hero_profile';
    const profile = JSON.parse(localStorage.getItem(key) ?? '{}');
    localStorage.setItem(key, JSON.stringify({ ...profile, hourly_wage: 25, pay_type: 'hourly' }));
  });
  await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  const hero = page.getByTestId('hero-debt-free-date');
  await expect(hero).toBeVisible();
  const expectedHours = await page.evaluate(async () => {
    const { simulatePayoff } = await import('/src/lib/debtCalculations.ts');
    const { reclaimedWorkHours } = await import('/src/lib/workHours.ts');
    const debts = JSON.parse(localStorage.getItem('demo-hero-00000000_debts') ?? '[]');
    const schedule = simulatePayoff(debts.map((d: any) => ({ id: d.id, name: d.name, balance: d.balance, min: d.minimum_payment, apr: d.interest_rate, type: d.type })), 399, 'Snowball');
    return reclaimedWorkHours(schedule.totalInterest, 25)?.toLocaleString('en-US');
  });
  await expect(hero.locator('.sr-only')).toHaveText(new RegExp(`^Debt-free by [A-Z][a-z]+ \\d{4}, 25 months away, about ${expectedHours} work hours you get back\\.$`));
  await expect(hero.locator('[aria-hidden="true"]')).toContainText(`25 months away, about ${expectedHours} work hours you get back.`);
  const zoe = page.getByTestId('zoe-priority-reason');
  await expect(zoe).toContainText('Zoe');
  await expect(zoe.getByRole('link', { name: 'Change plan', exact: true })).toHaveAttribute('href', '/debts');

  // A plain visit records milestones already reached without any confetti.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('demo-hero-00000000_celebrated-milestones'))).not.toBeNull();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('hero-debt-free-date')).toBeVisible();
  await expect(page.locator('body > canvas')).toHaveCount(0);
});

test('emergency fund priority scrolls to and focuses its dashboard goal', async ({ page }) => {
  await seedDemoData(page);
  await page.evaluate(() => {
    localStorage.setItem('demo-hero-00000000_debts', '[]');
    const key = 'demo-hero-00000000_bdt_hero_profile';
    const profile = JSON.parse(localStorage.getItem(key) ?? '{}');
    localStorage.setItem(key, JSON.stringify({ ...profile, onboarding_completed: false }));
  });
  await page.goto('/dashboard');
  await expect(page.getByText('Build your emergency fund', { exact: true })).toBeVisible();
  const zoe = page.getByTestId('zoe-priority-reason');
  await expect(zoe).toBeVisible();
  const adjustGoal = zoe.getByRole('button', { name: 'Adjust your goal', exact: true });
  await expect(adjustGoal).toBeVisible();
  await expect(zoe.getByRole('link', { name: 'Change plan', exact: true })).toHaveCount(0);
  await adjustGoal.click();
  const emergencyFund = page.getByTestId('emergency-fund-card');
  await expect(emergencyFund).toBeFocused();
  await expect(emergencyFund).toBeInViewport();
});

test('salary uses the same work-hours conversion as onboarding and missing pay omits hours', async ({ page }) => {
  await seedDemoData(page);
  const hours = await page.evaluate(async () => {
    const { reclaimedWorkHours } = await import('/src/lib/workHours.ts');
    const key = 'demo-hero-00000000_bdt_hero_profile';
    const profile = JSON.parse(localStorage.getItem(key) ?? '{}');
    localStorage.setItem(key, JSON.stringify({ ...profile, pay_type: 'salary', annual_salary: 62400, hourly_wage: null }));
    return { salary: reclaimedWorkHours(30000, null, 'salary', 62400), hourly: reclaimedWorkHours(30000, 30) };
  });
  expect(hours).toEqual({ salary: 1000, hourly: 1000 });
  await page.goto('/dashboard');
  await expect(page.getByTestId('hero-debt-free-date')).toContainText('work hours you get back');
  await page.evaluate(() => {
    const key = 'demo-hero-00000000_bdt_hero_profile';
    const profile = JSON.parse(localStorage.getItem(key) ?? '{}');
    localStorage.setItem(key, JSON.stringify({ ...profile, pay_type: 'hourly', annual_salary: null, hourly_wage: null }));
  });
  await page.reload();
  await expect(page.getByTestId('hero-debt-free-date').locator('.sr-only')).toHaveText(/^Debt-free by [A-Z][a-z]+ \d{4}, 25 months away\.$/);
});

test('a plan that never pays off shows a useful message and Change plan link', async ({ page }) => {
  await seedDemoData(page);
  await page.evaluate(() => {
    const key = 'demo-hero-00000000_debts';
    const debts = JSON.parse(localStorage.getItem(key) ?? '[]');
    localStorage.setItem(key, JSON.stringify([{ ...debts[0], balance: 1000000, interest_rate: 30, minimum_payment: 1 }]));
  });
  await page.goto('/dashboard');
  const message = page.getByTestId('hero-no-payoff-date');
  await expect(message).toContainText('No debt-free date yet');
  await expect(message).toContainText("Your current payments don't pay these debts off. Add an extra payment to see your date.");
  await expect(message.getByRole('link', { name: 'Change plan' })).toHaveAttribute('href', '/debts');
  await expect(page.getByTestId('hero-debt-free-date')).toHaveCount(0);
});

test('payoff transitions outside Dashboard claim each debt once and preserve reduced motion', async ({ page }) => {
  await seedDemoData(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/transactions');
  const claims = await page.evaluate(async () => {
    const { celebrateDebtChanges } = await import('/src/lib/debtMilestones.ts');
    let events = 0;
    window.addEventListener('debt-paid-milestone', () => { events++; });
    const debt = { id: 'outside-dashboard', name: 'Test loan', balance: 100 };
    const paid = { ...debt, balance: 0 };
    celebrateDebtChanges('demo-hero-00000000', [debt], [paid]);
    celebrateDebtChanges('demo-hero-00000000', [debt], [paid]);
    celebrateDebtChanges('demo-hero-00000000', [paid], [paid]);
    await new Promise(resolve => setTimeout(resolve, 50));
    return events;
  });
  expect(claims).toBe(1);
  await expect(page.getByRole('dialog')).toContainText('Test loan');
  await expect(page.locator('body > canvas')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('dialog')).toHaveCount(0);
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

test('logging a final payment on Transactions celebrates once and saves the zero balance', async ({ page }) => {
  await seedDemoData(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/transactions');
  await page.getByRole('button', { name: 'Add Transaction', exact: true }).click();
  const form = page.getByRole('dialog');
  await page.locator('#transaction-amount').fill('2800');
  await page.locator('#transaction-description').fill('Pay Chase balance');
  await form.getByRole('combobox').filter({ has: page.locator('svg.lucide-chevrons-up-down') }).click();
  await page.getByPlaceholder('Search categories...').fill('Debt Payments');
  await page.getByRole('option', { name: 'Debt Payments', exact: true }).click();
  await page.locator('#transaction-debt').click();
  await page.getByRole('option', { name: /Chase Freedom/ }).click();
  await form.getByRole('button', { name: 'Add Transaction', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText("You've paid off Chase Freedom!");
  await expect.poll(() => page.evaluate(() => {
    const debts = JSON.parse(localStorage.getItem('demo-hero-00000000_debts') ?? '[]');
    return debts.find((d: { name: string; balance: number }) => d.name === 'Chase Freedom')?.balance;
  })).toBe(0);
  await expect(page.locator('body > canvas')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/dashboard');
  await expect(page.getByTestId('hero-debt-free-date')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('payoff projection advice names the same debt as Next priority for each strategy', async ({ page }) => {
  await seedDemoData(page);
  await page.evaluate(() => {
    localStorage.setItem('zora_opened', 'true');
    localStorage.setItem('zora_intro_dismissed', 'true');
  });
  for (const strategy of ['Snowball', 'Avalanche'] as const) {
    const target = await page.evaluate(async (chosen) => {
      localStorage.setItem('demo-hero-00000000_bdt_strategy', JSON.stringify(chosen));
      const { strategyTargetDebt } = await import('/src/lib/strategyTarget.ts');
      const debts = JSON.parse(localStorage.getItem('demo-hero-00000000_debts') ?? '[]');
      return strategyTargetDebt(debts, chosen)?.name as string;
    }, strategy);
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(`Pay off ${target}`, { exact: true })).toBeVisible();
    const insight = page.getByTestId('debt-payoff-insight');
    await expect(insight).toContainText(`Focus on paying off ${target} first.`);
    await expect(insight).toContainText(strategy === 'Avalanche' ? 'highest interest rate first' : 'smallest balance first');
    await expect(insight).not.toContainText('due to its high');
  }
});
