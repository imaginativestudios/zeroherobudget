import { useMemo } from 'react';
import { useUserLocalStorage } from './useUserLocalStorage';
import { useLocalExpenses } from './useLocalExpenses';
import { PLAN_EXTRA_KEY } from '@/lib/planExtra';

// Export individual hooks for each setting
export const useStrategy = () => useUserLocalStorage('bdt_strategy', 'Snowball');
/** Extra monthly payment the user added to their payoff plan (per account, demo included). */
export const usePlanExtra = () => useUserLocalStorage<number>(PLAN_EXTRA_KEY, 0);
export const useAssets = () => useUserLocalStorage('bdt_assets', []);
export const useGroupOrder = () => useUserLocalStorage('bdt_group_order', []);

/**
 * Planned budget lines in the legacy `{ planned }` shape, read from the same
 * `expenses` list the Budget page edits (signed-in, demo and signed-out alike).
 * Income lines are excluded. The retired `bdt_expenses` list is left in
 * storage untouched.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const useExpenses = (): [any[], (value: any) => void, boolean] => {
  const { expenses, isLoading } = useLocalExpenses('critical');
  const planned = useMemo(
    () => expenses.filter(e => !e.is_income).map(e => ({ ...e, planned: e.amount })),
    [expenses]
  );
  return [planned, () => {}, isLoading];
};

/**
 * Monthly income, one source of truth: the sum of Income-group lines on the
 * Budget page when at least one has an amount above 0, otherwise the saved
 * `bdt_income` value (0 for an account with nothing saved). The 4th item says
 * whether the figure comes from Budget lines (then edit it on the Budget page).
 */
export const useIncome = (): [number, (value: number | ((prev: number) => number)) => void, boolean, boolean] => {
  const [saved, setSaved, isLoading] = useUserLocalStorage<number>('bdt_income', 0);
  const { expenses } = useLocalExpenses('critical');
  const lineTotal = useMemo(
    () => expenses.filter(e => e.is_income).reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [expenses]
  );
  const fromLines = expenses.some(e => e.is_income && Number(e.amount) > 0);
  return [fromLines ? lineTotal : (Number(saved) || 0), setSaved, isLoading, fromLines];
};
