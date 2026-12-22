import { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/hooks/useAuth';
import { DEMO_USER_ID } from '@/lib/constants';
import { DEBT_PAID_EVENT, type PaidDebtNotice } from '@/lib/debtMilestones';
import { DebtVictoryModal } from '@/components/behavioral/DebtVictoryModal';

/** One app-wide modal, regardless of which page saved the payment. */
export function DebtMilestoneCelebration() {
  const { user } = useAuth();
  const accountId = user?.id ?? DEMO_USER_ID;
  const navigate = useNavigate();
  const [pending, setPending] = useState<PaidDebtNotice[]>([]);
  useEffect(() => {
    setPending([]);
    const onPaid = (event: Event) => {
      const notice = (event as CustomEvent<PaidDebtNotice>).detail;
      if (notice.accountId === accountId) setPending(list => [...list, notice]);
    };
    window.addEventListener(DEBT_PAID_EVENT, onPaid);
    return () => window.removeEventListener(DEBT_PAID_EVENT, onPaid);
  }, [accountId]);
  const notice = pending[0];
  const dismiss = () => setPending(list => list.slice(1));
  return <DebtVictoryModal key={notice?.id ?? 'closed'} open={!!notice} debtName={notice?.name ?? ''} nextDebt={notice?.nextDebt}
    onOpenChange={open => { if (!open) dismiss(); }}
    onViewBattlePlan={() => { dismiss(); navigate('/debts'); }} />;
}