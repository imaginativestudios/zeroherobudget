import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { DEMO_USER_ID } from '@/lib/constants';
import {
  EMERGENCY_FUND_MILESTONE,
  claimMilestone,
  fireMilestoneConfetti,
  readMilestones,
  seedMilestones,
  type MilestoneId,
} from '@/lib/celebrate';

interface Options {
  /** True once every value passed below has loaded. */
  ready: boolean;
  /** Emergency fund balance, when this screen knows it. */
  emergencyFund?: number | undefined;
  /** Planned non-income budget total, when this screen knows it. */
  plannedBudget?: number | undefined;
  /** Ids of debts with a zero balance, when this screen knows them. */
  paidDebtIds?: string[] | undefined;
}

/**
 * Fires confetti once per account for the emergency fund and first budget
 * milestones. The first time an account is seen, milestones it already reached
 * are recorded silently so existing users never get a replay on a normal visit.
 */
export function useMilestoneCelebrations({ ready, emergencyFund, plannedBudget, paidDebtIds }: Options) {
  const { user } = useAuth();
  const accountId = user?.id ?? DEMO_USER_ID;

  useEffect(() => {
    if (!ready) return;
    const reached: MilestoneId[] = [];
    if (emergencyFund !== undefined && emergencyFund >= EMERGENCY_FUND_MILESTONE) reached.push('emergency-fund-1000');
    if (plannedBudget !== undefined && plannedBudget > 0) reached.push('first-budget');

    if (readMilestones(accountId) === null) {
      seedMilestones(accountId, [...reached, ...(paidDebtIds ?? []).map(id => `debt-paid:${id}`)]);
      return;
    }
    let fire = false;
    for (const id of reached) if (claimMilestone(accountId, id)) fire = true;
    if (fire) fireMilestoneConfetti();
  }, [ready, accountId, emergencyFund, plannedBudget, paidDebtIds]);
}
