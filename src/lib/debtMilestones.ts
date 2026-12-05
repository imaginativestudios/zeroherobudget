import { claimMilestone } from '@/lib/celebrate';

export const DEBT_PAID_EVENT = 'debt-paid-milestone';
export interface PaidDebtNotice { accountId: string; id: string; name: string; nextDebt: { name: string; balance: number } | null; }

/** Only actual positive-to-zero writes celebrate, never loading existing debts. */
export function celebrateDebtChanges(accountId: string, previous: unknown, next: unknown): void {
  if (!Array.isArray(previous) || !Array.isArray(next)) return;
  for (const debt of next) {
    const old = previous.find(item => item?.id === debt?.id);
    if (!debt || typeof debt.id !== 'string' || !(old?.balance > 0) || debt.balance !== 0) continue;
    if (!claimMilestone(accountId, `debt-paid:${debt.id}`)) continue;
    const following = next.find(item => item?.balance > 0);
    const detail: PaidDebtNotice = { accountId, id: debt.id, name: debt.name || 'Debt', nextDebt: following ? { name: following.name, balance: following.balance } : null };
    queueMicrotask(() => window.dispatchEvent(new CustomEvent(DEBT_PAID_EVENT, { detail })));
  }
}