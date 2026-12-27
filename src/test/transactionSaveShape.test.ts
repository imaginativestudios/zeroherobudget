import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { toDbPatch, toDbRow } from '@/hooks/useLocalTransactions';

const base = {
  date: '2026-12-27',
  description: 'Coffee',
  amount: 4.5,
  category: 'Food & Dining',
  account_id: 'default-checking',
  flow: 'out' as const,
};

describe('saving a transaction to the account', () => {
  it('writes income and expense as the flow', () => {
    expect(toDbRow(base).flow).toBe('expense');
    expect(toDbRow({ ...base, flow: 'in' }).flow).toBe('income');
    expect(toDbPatch({ flow: 'in' })).toEqual({ flow: 'income' });
  });

  it('drops placeholder account and debt ids instead of failing the save', () => {
    const row = toDbRow({ ...base, debt_id: 'debt-1' });
    expect(row.account_id).toBeNull();
    expect(row.debt_id).toBeNull();
    const real = '3f2b8a52-7c1e-4c0a-9d53-0a6a1f0f9b11';
    expect(toDbRow({ ...base, account_id: real }).account_id).toBe(real);
  });

  it('sends only real columns when editing', () => {
    const patch = toDbPatch({
      description: 'Edited',
      amount: 9,
      account_id: 'default-checking',
      // Screen-only fields the Transactions page spreads in.
      ...({ accountId: 'default-checking', debtId: '', expenseId: undefined } as object),
    });
    expect(patch).toEqual({ description: 'Edited', amount: 9, account_id: null });
  });

  it('the database accepts every flow value the app and bank sync write', () => {
    const dir = resolve(__dirname, '../../supabase/migrations');
    const latest = readdirSync(dir)
      .sort()
      .map((f) => readFileSync(resolve(dir, f), 'utf8'))
      .filter((sql) => sql.includes('ADD CONSTRAINT transactions_flow_check'))
      .pop();
    expect(latest).toBeDefined();
    const rule = latest!.slice(latest!.lastIndexOf('ADD CONSTRAINT transactions_flow_check'));
    for (const v of ['in', 'out', 'income', 'expense']) expect(rule).toContain(`'${v}'`);
  });
});
