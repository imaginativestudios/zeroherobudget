export type PayoffStrategy = 'Snowball' | 'Avalanche';

interface TargetDebt {
  balance: number;
  interest_rate: number;
}

/**
 * The debt the chosen strategy attacks next, using the same order as the
 * payoff simulation: Snowball is smallest balance first, Avalanche is highest
 * APR first. The budget coach, dashboard and plan page all point at this debt.
 */
export function strategyTargetDebt<T extends TargetDebt>(debts: T[], strategy: PayoffStrategy | string): T | null {
  const active = debts.filter(d => (d.balance || 0) > 0);
  if (!active.length) return null;
  const sorted = [...active].sort(strategy === 'Avalanche'
    ? (a, b) => b.interest_rate - a.interest_rate || a.balance - b.balance
    : (a, b) => a.balance - b.balance || b.interest_rate - a.interest_rate);
  return sorted[0] ?? null;
}

/** Why that debt is next, in plain words. */
export const strategyReason = (strategy: PayoffStrategy | string): string =>
  strategy === 'Avalanche' ? 'highest interest rate first' : 'smallest balance first';
