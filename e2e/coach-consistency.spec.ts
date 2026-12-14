import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';
import { monthlyDebtExtra, isExtraDebtPaymentLine } from '../src/lib/budgetMath';
import { strategyTargetDebt } from '../src/lib/strategyTarget';
import { calculateSurplusPower } from '../src/lib/debtInsights';

const ID = 'demo-hero-00000000';

test('one shared number: leftover plus extra debt payment lines plus the saved plan extra', () => {
  const lines = [
    { name: 'Rent', category: 'Housing', amount: 1000 },
    { name: 'Amex', category: 'Debt Payments', amount: 90 },
    { name: 'Extra Amex Payment', category: 'Debt Payments', amount: 64 },
    { name: 'Extra treats', category: 'Food', amount: 30 },
    { name: 'Paycheck', category: 'Income', amount: 2000, is_income: true },
  ];
  // 2000 income - 1184 planned = 816 leftover; only the Debt Payments "Extra" line is added back.
  expect(monthlyDebtExtra(2000, lines, 300)).toEqual({ leftover: 816, extraLines: 64, planExtra: 300, total: 1180 });
  expect(isExtraDebtPaymentLine(lines[1])).toBe(false);
  expect(isExtraDebtPaymentLine(lines[3])).toBe(false);
  // A fully assigned budget still sends its extra debt line to debt.
  expect(monthlyDebtExtra(1184, lines, 0).total).toBe(64);
});

test('strategy target: Snowball smallest balance, Avalanche highest APR', () => {
  const debts = [
    { name: 'Amex', balance: 3500, interest_rate: 23.99 },
    { name: 'Chase Freedom', balance: 2800, interest_rate: 19.49 },
    { name: 'Paid', balance: 0, interest_rate: 30 },
  ];
  expect(strategyTargetDebt(debts, 'Snowball')?.name).toBe('Chase Freedom');
  expect(strategyTargetDebt(debts, 'Avalanche')?.name).toBe('Amex');
});

test('surplus message names both figures so they cannot contradict', () => {
  const expenses = [{ name: 'Rent', category: 'Housing', amount: 1000, is_income: false }];
  const debts = [{ minimum_payment: 100 }];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = calculateSurplusPower(expenses as any, debts as any, 2000, 64);
  expect(result.surplusPower).toBe(900);
  expect(result.debtExtra).toBe(64);
  expect(result.heroMessage).toBe('$900 is left after essentials and minimum debt payments. $64 of it is going to debt beyond minimums. The rest is planned for other spending and savings.');
});

test('coach follows the chosen strategy in the local draft', async ({ page }) => {
  await seedDemoData(page);
  const drafts = await page.evaluate(async (id) => {
    const { generateLocalDraft } = await import('/src/lib/budgetDraftEngine.ts');
    const base = {
      income: 5800,
      expenses: JSON.parse(localStorage.getItem(`${id}_expenses`) ?? '[]'),
      debts: JSON.parse(localStorage.getItem(`${id}_debts`) ?? '[]'),
      transactions: [],
      subscriptions: [],
    };
    const pick = (strategy: 'Snowball' | 'Avalanche') => {
      const draft = generateLocalDraft({ ...base, strategy });
      const extra = draft.allocations.find((a: { name: string }) => a.name.startsWith('Extra'));
      return { name: extra?.name, category: extra?.category, reasoning: extra?.reasoning, summary: draft.summary };
    };
    return { snowball: pick('Snowball'), avalanche: pick('Avalanche') };
  }, ID);
  expect(drafts.snowball.name).toBe('Extra Chase Freedom Payment');
  expect(drafts.snowball.category).toBe('Debt Payments');
  expect(drafts.snowball.reasoning).toContain('Your Snowball plan targets Chase Freedom next (smallest balance first)');
  expect(drafts.snowball.summary).toContain('Chase Freedom, the next debt in your Snowball plan');
  expect(drafts.avalanche.name).toBe('Extra Amex Payment');
  expect(drafts.avalanche.reasoning).toContain('Your Avalanche plan targets Amex next (highest interest rate first)');
});

test('after Apply All the dashboard, surplus card, simulator and coach agree', async ({ page }) => {
  test.setTimeout(90000);
  await seedDemoData(page);
  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Draft My Budget', exact: true }).click();

  // The coach targets the same debt as the Snowball plan and says so.
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByText('Extra Chase Freedom Payment', { exact: true })).toBeVisible({ timeout: 15000 });
  await expect(sheet.getByText(/Chase Freedom, the next debt in your Snowball plan/)).toBeVisible();
  await expect(sheet.getByText(/Extra Amex Payment/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Apply All', exact: true }).click();
  await expect(sheet).toBeHidden();

  // The whole budget is assigned, yet the extra debt line still counts as money for debt.
  const stored = await page.evaluate((id) => {
    const rows = JSON.parse(localStorage.getItem(`${id}_expenses`) ?? '[]');
    return {
      planned: rows.filter((r: { is_income: boolean }) => !r.is_income).reduce((s: number, r: { amount: number }) => s + r.amount, 0),
      extra: rows.find((r: { name: string }) => r.name === 'Extra Chase Freedom Payment')?.amount ?? 0,
    };
  }, ID);
  expect(stored.planned).toBe(5800);
  expect(stored.extra).toBeGreaterThan(0);
  const shared = `$${stored.extra}`;

  // Dashboard: Available for Debt and the surplus card show the same shared number.
  const available = page.locator('div').filter({ has: page.getByText('Available for Debt', { exact: true }) }).last();
  await expect(available).toContainText(shared);
  await expect(page.getByText('Left after essentials', { exact: true })).toBeVisible();
  await expect(page.getByText('Monthly Surplus')).toHaveCount(0);
  await expect(page.getByTestId('surplus-debt-extra')).toHaveText(`Going to debt beyond minimums${shared}/mo`);
  const surplus = (await page.getByTestId('surplus-amount').innerText()).trim();
  await expect(page.getByText(`${surplus} is left after essentials and minimum debt payments. ${shared} of it is going to debt beyond minimums. The rest is planned for other spending and savings.`)).toBeVisible();

  // The dashboard payoff card reports real interest, never $0 on unpaid debt.
  const interest = page.getByTestId('dashboard-plan-interest');
  await expect(interest).toHaveText(/^\$[\d,]+ interest$/);
  expect(await interest.innerText()).not.toBe('$0 interest');
  const heroDate = await page.getByTestId('hero-debt-free-date').locator('.sr-only').innerText();
  const months = Number(heroDate.match(/(\d+) months away/)?.[1]);

  // Debt payoff plan: same extra, same length, same interest.
  await page.goto('/debts');
  await expect(page.getByTestId('budget-extra-lines')).toContainText(`${shared}/mo`);
  await expect(page.getByText(`Extra: ${shared}/mo`)).toBeVisible();
  await expect(page.getByText(`Extra Budget: ${shared}`)).toBeVisible();
  await expect(page.getByTestId('current-months')).toHaveText(`${months} months`);
  const planInterest = await page.locator('div.flex.items-center.justify-between').filter({ hasText: 'Total Interest' }).first().locator('span.font-bold').innerText();
  await page.goto('/dashboard');
  await expect(page.getByTestId('dashboard-plan-interest')).toHaveText(`${planInterest} interest`);
});
