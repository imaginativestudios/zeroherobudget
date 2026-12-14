import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';
import { monthlyDebtExtra, isExtraDebtPaymentLine } from '../src/lib/budgetMath';
import { strategyTargetDebt } from '../src/lib/strategyTarget';
import { calculateSurplusPower } from '../src/lib/debtInsights';
import { generateBehavioralHints } from '../src/lib/behavioralHints';

const ID = 'demo-hero-00000000';

test('debt plan hints describe the shared amount without surplus or em dashes', () => {
  const base = {
    moatProgress: 10, moatTarget: 1000, moatCurrent: 100, leftover: 421,
    totalDebt: 54000, highestApr: 24, strategy: 'Snowball' as const,
    avalancheSavings: 0, survivalOverBudget: false, debtCount: 3, hasHighInterestDebt: true,
  };
  const messages = [0, 10, 50, 100].flatMap(moatProgress =>
    generateBehavioralHints({ ...base, moatProgress, leftover: moatProgress === 0 ? 0 : 421 })
  );
  for (const hint of messages) {
    expect(hint.message).not.toMatch(/surplus|\u2014|aggressively/i);
  }
  for (const id of ['moat-vulnerable', 'moat-complete-attack', 'balanced-approach']) {
    expect(messages.find(hint => hint.id === id)?.message).toContain('$421 a month');
  }
  expect(messages.find(hint => hint.id === 'moat-vulnerable')?.action?.label).toBe('View Emergency Fund');
  expect(messages.find(hint => hint.id === 'no-surplus')?.message).toContain('no extra money for debt or savings');
});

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

test('coach never reduces the money already going to debt', async ({ page }) => {
  await seedDemoData(page);
  const out = await page.evaluate(async () => {
    const { generateLocalDraft } = await import('/src/lib/budgetDraftEngine.ts');
    const { monthlyDebtExtra } = await import('/src/lib/budgetMath.ts');
    const today = new Date();
    const soon = new Date(today.getTime() + 3 * 86400000).toISOString().slice(0, 10);
    const debts = [
      { name: 'Amex', balance: 3500, interest_rate: 23.99, minimum_payment: 90 },
      { name: 'Chase Freedom', balance: 2800, interest_rate: 19.49, minimum_payment: 60 },
    ];
    const line = (id: string, name: string, category: string, amount: number) => ({ id, name, category, amount, is_income: false });
    // Applies a draft the way Apply All does, then reads the shared number.
    const run = (income: number, expenses: ReturnType<typeof line>[], extra: Record<string, unknown> = {}) => {
      const draft = generateLocalDraft({ income, expenses, debts, transactions: [], subscriptions: [], strategy: 'Snowball', ...extra } as never);
      const after = [
        ...expenses.map((e) => ({ ...e, amount: draft.allocations.find((a: { expenseId: string }) => a.expenseId === e.id)?.suggestedAmount ?? e.amount })),
        ...draft.allocations.filter((a: { expenseId: string }) => a.expenseId === 'new').map((a: { name: string; category: string; suggestedAmount: number }) => line('n', a.name, a.category, a.suggestedAmount)),
      ];
      const extraLine = draft.allocations.find((a: { expenseId: string; name: string }) => a.expenseId === 'new' && a.name.startsWith('Extra'));
      return {
        before: monthlyDebtExtra(income, expenses, 0).total,
        after: monthlyDebtExtra(income, after, 0).total,
        extra: extraLine?.suggestedAmount ?? 0,
        reasoning: extraLine?.reasoning ?? '',
        savings: draft.allocations.find((a: { category: string }) => a.category === 'Savings')?.suggestedAmount ?? 0,
        food: draft.allocations.find((a: { name: string }) => a.name === 'Groceries')?.suggestedAmount,
        summary: draft.summary,
      };
    };
    const rent = line('r', 'Rent', 'Housing', 1000);
    const spent = (amount: number) => ({ id: 't', date: today.toISOString().slice(0, 10), amount, category: 'Food', flow: 'out' });
    return {
      // $600 unassigned and an existing $100 extra line: $700 was going to debt.
      kept: run(2000, [rent, line('g', 'Groceries', 'Food', 300), line('x', 'Extra Amex Payment', 'Debt Payments', 100)]),
      // Spending history above the plan may not eat the debt money.
      history: run(2000, [rent, line('g', 'Groceries', 'Food', 300)], { transactions: [spent(2400)] }),
      // History below the plan frees money: all of the old amount stays, 10% of the rest is added.
      freed: run(2000, [rent, line('g', 'Groceries', 'Food', 300)], { transactions: [spent(300)] }),
      // A bill due soon takes most of it: the coach says so plainly.
      short: run(1700, [rent, line('n1', 'Netflix', 'Entertainment', 10)], {
        subscriptions: [{ name: 'Netflix', amount: 600, billing_cycle: 'monthly', next_billing_date: soon, is_active: true }],
      }),
    };
  });

  expect(out.kept.before).toBe(700);
  expect(out.kept.after).toBe(700);
  expect(out.kept.extra).toBe(600);
  expect(out.kept.savings).toBe(0);
  expect(out.kept.reasoning).toContain('This keeps the $600 a month that was already going to debt beyond minimums');
  expect(out.kept.summary).toContain("I've kept the $600 a month already going to debt beyond minimums, pointed at Chase Freedom, the next debt in your Snowball plan");

  expect(out.history.before).toBe(700);
  expect(out.history.food).toBe(300);
  expect(out.history.after).toBe(700);

  expect(out.freed.food).toBeLessThan(300);
  expect(out.freed.extra).toBe(700 + Math.floor((300 - out.freed.food!) * 0.1));
  expect(out.freed.after).toBeGreaterThan(700);
  expect(out.freed.savings).toBe(2000 - 1000 - out.freed.food! - out.freed.extra);

  expect(out.short.before).toBe(690);
  expect(out.short.after).toBe(100);
  expect(out.short.savings).toBe(0);
  expect(out.short.reasoning).toContain('$690 a month was going to debt beyond minimums, but your fixed bills now leave $100 for it, $590 less than before.');
  expect(out.short.summary).toContain('Your fixed bills leave $100 a month for debt beyond minimums, down from $690 before this draft.');
});

test('after Apply All the dashboard, surplus card, simulator and coach agree', async ({ page }) => {
  test.setTimeout(90000);
  await seedDemoData(page);
  await page.goto('/dashboard');

  // What was going to debt, and the debt-free date, before the coach.
  const beforeText = await page.getByTestId('surplus-debt-extra').innerText();
  const sharedBefore = Number(beforeText.replace(/,/g, '').match(/\$(\d+)/)?.[1]);
  expect(sharedBefore).toBeGreaterThan(0);
  const heroBefore = await page.getByTestId('hero-debt-free-date').locator('.sr-only').innerText();
  const monthsBefore = Number(heroBefore.match(/(\d+) months away/)?.[1]);
  expect(monthsBefore).toBeGreaterThan(0);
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
  // Accepting the coach never lowers the money going to debt.
  expect(stored.extra).toBeGreaterThanOrEqual(sharedBefore);
  const shared = `$${stored.extra.toLocaleString('en-US')}`;

  // Dashboard: Available for Debt and the surplus card show the same shared number.
  const available = page.locator('div').filter({ has: page.getByText('Available for Debt', { exact: true }) }).last();
  await expect(available).toContainText(shared);
  const safetyNet = page.locator('div.flex-1.space-y-2').filter({ has: page.getByText('Build your safety net', { exact: true }) });
  await expect(safetyNet).toContainText(`Your plan sends ${shared} a month to debt.`);
  await expect(safetyNet).not.toContainText(/surplus/i);
  await expect(page.getByText('Left after essentials', { exact: true })).toBeVisible();
  await expect(page.getByText('Monthly Surplus', { exact: true })).toHaveCount(0);
  await expect(page.getByTestId('surplus-debt-extra')).toHaveText(`Going to debt beyond minimums${shared}/mo`);
  const surplus = (await page.getByTestId('surplus-amount').innerText()).trim();
  await expect(page.getByText(`${surplus} is left after essentials and minimum debt payments. ${shared} of it is going to debt beyond minimums. The rest is planned for other spending and savings.`)).toBeVisible();

  // The dashboard payoff card reports real interest, never $0 on unpaid debt.
  const interest = page.getByTestId('dashboard-plan-interest');
  await expect(interest).toHaveText(/^\$[\d,]+ interest$/);
  expect(await interest.innerText()).not.toBe('$0 interest');
  const heroDate = await page.getByTestId('hero-debt-free-date').locator('.sr-only').innerText();
  const months = Number(heroDate.match(/(\d+) months away/)?.[1]);
  // The debt-free date is the same as before applying, or sooner.
  expect(months).toBeLessThanOrEqual(monthsBefore);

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
