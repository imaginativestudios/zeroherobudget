import { formatCurrency } from '@/lib/constants';

/** Per-account key for the extra monthly payment the user added to their plan. */
export const PLAN_EXTRA_KEY = 'bdt_plan_extra';

/** Stored values can be missing or malformed; the plan only ever adds a whole, non-negative amount. */
export const cleanPlanExtra = (value: unknown): number => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

interface PlanUpdate {
  /** Extra dollars a month added by this change. */
  added: number;
  /** Strategy name when this change switched it. */
  switchedTo?: string | undefined;
  /** New debt-free label, or '—' when the plan does not clear the debt. */
  debtFreeDate: string;
  monthsSooner: number;
}

/** Toast wording after applying a simulated plan: says exactly what changed. */
export function planUpdatedMessage({ added, switchedTo, debtFreeDate, monthsSooner }: PlanUpdate): string {
  const parts: string[] = [];
  if (added > 0) parts.push(`${formatCurrency(added)} more a month`);
  if (switchedTo) parts.push(`switched to ${switchedTo}`);
  if (debtFreeDate && debtFreeDate !== '—') {
    const sooner = monthsSooner > 0 ? ` (${monthsSooner} month${monthsSooner === 1 ? '' : 's'} sooner)` : '';
    parts.push(`debt-free by ${debtFreeDate}${sooner}`);
  }
  return parts.length ? `Plan updated: ${parts.join(', ')}` : 'Plan updated';
}
