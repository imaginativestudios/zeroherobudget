import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from './useAuth';
import { DEMO_USER_ID } from '@/lib/demoDataLoader';
import { safeLocalStorage } from '@/lib/safeStorage';
import { useUserLocalStorage } from './useUserLocalStorage';
import { useLocalExpenses } from './useLocalExpenses';
import { PLAN_EXTRA_KEY, cleanPlanExtra } from '@/lib/planExtra';
import { monthlyDebtExtra, type DebtExtra } from '@/lib/budgetMath';

// Export individual hooks for each setting
export const useStrategy = () => useUserLocalStorage('bdt_strategy', 'Snowball');
/** Extra monthly payment the user added to their payoff plan (per account, demo included). */
const PLAN_EXTRA_EVENT = 'zh:plan-extra-changed';
const subscribePlanExtra = (onChange: () => void) => {
  window.addEventListener(PLAN_EXTRA_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(PLAN_EXTRA_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
};
const readPlanExtra = (key: string): number => {
  try {
    return cleanPlanExtra(JSON.parse(safeLocalStorage.getItem(key) ?? '0'));
  } catch {
    return 0;
  }
};
// Every mounted reader (plan page, dashboard, app-shell triggers) follows the
// same stored value, so removing or applying the extra updates them together.
export const usePlanExtra = (): [number, (value: number) => void] => {
  const { user } = useAuth();
  const key = `${user?.id ?? DEMO_USER_ID}_${PLAN_EXTRA_KEY}`;
  const value = useSyncExternalStore(subscribePlanExtra, () => readPlanExtra(key));
  const setValue = useCallback((next: number) => {
    safeLocalStorage.setItem(key, JSON.stringify(cleanPlanExtra(next)));
    window.dispatchEvent(new Event(PLAN_EXTRA_EVENT));
  }, [key]);
  return [value, setValue];
};
export interface Asset {
  id: string;
  name: string;
  value: number;
}

export const useAssets = () => useUserLocalStorage<Asset[]>('bdt_assets', []);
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

/**
 * Monthly money going to debt beyond minimums, with its parts: unassigned
 * budget leftover, extra debt payment lines and the extra saved to the plan.
 * Use `total` wherever a screen shows money for debt or a payoff figure.
 */
export const useDebtExtra = (): DebtExtra => {
  const [income] = useIncome();
  const [expenses] = useExpenses();
  const [planExtra] = usePlanExtra();
  return useMemo(() => monthlyDebtExtra(income, expenses, planExtra), [income, expenses, planExtra]);
};
