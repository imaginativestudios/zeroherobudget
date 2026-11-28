import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';

test.setTimeout(90000);

for (const signedIn of [false, true]) {
  test(`${signedIn ? 'account-scoped' : 'demo'} Dashboard edit updates the amount and available budget without navigation`, async ({ page }) => {
    const accountId = signedIn ? 'dashboard-budget-user' : 'demo-hero-00000000';
    if (signedIn) {
      await page.route(/\/src\/hooks\/useAuth\.ts(\?.*)?$/, route => route.fulfill({
        contentType: 'application/javascript',
        body: `const user = { id: '${accountId}' }; export const useAuth = () => ({ user, session: null });`,
      }));
    }
    await seedDemoData(page);
    if (signedIn) {
      await page.evaluate(id => {
        for (const key of Object.keys(localStorage)) {
          if (key.startsWith('demo-hero-00000000_')) {
            localStorage.setItem(key.replace('demo-hero-00000000', id), localStorage.getItem(key) ?? '');
          }
        }
      }, accountId);
    }
    await page.evaluate(() => {
      localStorage.setItem('zora_opened', 'true');
      localStorage.setItem('zora_intro_dismissed', 'true');
    });
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    const surplusDismiss = page.getByRole('button', { name: 'Maybe Later', exact: true });
    if (await surplusDismiss.isVisible()) await surplusDismiss.click();
    const edit = page.getByRole('button', { name: 'Rent amount', exact: true });
    await expect(edit).toHaveText('$1,450');
    await expect(page.getByText('$399', { exact: true }).first()).toBeVisible();
    await edit.click();
    const input = page.getByRole('spinbutton', { name: 'Rent amount', exact: true });
    await input.fill('1000');
    await input.press('Enter');
    await expect.poll(() => page.evaluate(id => {
      const rows = JSON.parse(localStorage.getItem(`${id}_expenses`) ?? '[]');
      return rows.find((row: { name: string }) => row.name === 'Rent')?.amount;
    }, accountId)).toBe(1000);
    await expect(edit).toHaveText('$1,000');
    await expect(page.getByText('$849', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('25 months away', { exact: true })).toHaveCount(0);
    const expected = await page.evaluate(async id => {
      const path = '/src/lib/debtCalculations.ts';
      const { simulatePayoff } = await import(/* @vite-ignore */ path);
      const debts = JSON.parse(localStorage.getItem(`${id}_debts`) ?? '[]');
      const result = simulatePayoff(debts.map((d: { id: string; name: string; balance: number; minimum_payment: number; interest_rate: number; type: string }) => ({
        id: d.id, name: d.name, balance: d.balance, min: d.minimum_payment, apr: d.interest_rate, type: d.type,
      })), 849, 'Snowball');
      return { months: result.timeline.length, date: result.timeline.at(-1)?.label };
    }, accountId);
    await expect(page.getByText(`${expected.months} months away`, { exact: true })).toBeVisible();
    await expect(page.getByText(expected.date, { exact: true }).first()).toBeVisible();
    await edit.click();
    await expect(input).toHaveValue('1000');
    await input.press('Escape');
  });
}

test('applying a multi-row draft updates existing lines, new lines and Dashboard totals immediately', async ({ page }) => {
  // Isolate draft application from the recommendation service, not its saves.
  await page.route(/\/src\/lib\/budgetDraftEngine\.ts(\?.*)?$/, route => route.fulfill({
    contentType: 'application/javascript',
    body: `export async function generateBudgetDraft(input) {
      return { summary: 'Test draft', allocations: [
        { expenseId: input.expenses.find(e => e.name === 'Rent').id, name: 'Rent', category: 'Housing', suggestedAmount: 1000, reasoning: 'Test' },
        { expenseId: input.expenses.find(e => e.name === 'Best Egg Loan').id, name: 'Best Egg Loan', category: 'Debt Payments', suggestedAmount: 700, reasoning: 'Test' },
        { expenseId: 'new', name: 'Test expense', category: 'Other', suggestedAmount: 100, reasoning: 'Test' }
      ] };
    }`,
  }));
  await seedDemoData(page);
  await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Draft My Budget', exact: true }).click();
  await page.getByRole('button', { name: 'Apply All', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Rent amount', exact: true })).toHaveText('$1,000');
  await expect(page.getByRole('button', { name: 'Best Egg Loan amount', exact: true })).toHaveText('$700');
  await expect(page.getByText('$857', { exact: true }).first()).toBeVisible();
  const stored = await page.evaluate(() => {
    const rows = JSON.parse(localStorage.getItem('demo-hero-00000000_expenses') ?? '[]');
    return { count: rows.length, total: rows.filter((r: { is_income: boolean }) => !r.is_income).reduce((s: number, r: { amount: number }) => s + r.amount, 0), added: rows.find((r: { name: string }) => r.name === 'Test expense')?.amount };
  });
  expect(stored).toEqual({ count: 30, total: 4943, added: 100 });
  await page.screenshot({ path: '/tmp/browser/dashboard-budget-draft.png' });
});