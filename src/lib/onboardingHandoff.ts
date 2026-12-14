import type { OnboardingData } from '@/hooks/useHeroProfile';
import { safeLocalStorage } from '@/lib/safeStorage';
import { clearCalculatorHandoff } from '@/lib/calculatorHandoff';
import { PLAN_EXTRA_KEY, cleanPlanExtra } from '@/lib/planExtra';

// Only the account returned by signup can consume this draft; never adopt another
// account's demo/profile data merely because it signs in on the same browser.
export function stageOnboarding(userId: string, data: OnboardingData, free: boolean) {
  safeLocalStorage.setItem(`${userId}_pending_onboarding`, JSON.stringify({ data, free }));
  // The calculator entries now travel with this account's draft, so the
  // browser-session copy is no longer needed.
  clearCalculatorHandoff();
}

export function applyPendingOnboarding(userId: string) {
  const pendingKey = `${userId}_pending_onboarding`;
  const raw = safeLocalStorage.getItem(pendingKey);
  if (!raw) return;
  const { data, free } = JSON.parse(raw) as { data: OnboardingData; free: boolean };
  const profileKey = `${userId}_bdt_hero_profile`;
  const previous = JSON.parse(safeLocalStorage.getItem(profileKey) ?? '{}');
  safeLocalStorage.setItem(profileKey, JSON.stringify({
    hourly_wage: null,
    moat_current: 0, last_active_date: null, activity_log: [], trial_started: false,
    ...previous,
    ...(data.hourlyWage !== undefined ? { hourly_wage: data.hourlyWage } : {}),
    ...(data.payType ? { pay_type: data.payType, annual_salary: data.payType === 'salary' ? data.annualSalary : undefined } : {}),
    moat_target: data.moatTarget ?? previous.moat_target ?? 1000,
    onboarding_completed: free || previous.onboarding_completed || false,
    onboarding_step: free ? undefined : 5,
    onboarding_data: free ? undefined : data,
  }));
  const vaultKey = `${userId}_bdt_savings_vault`;
  const vault = JSON.parse(safeLocalStorage.getItem(vaultKey) ?? '{}');
  safeLocalStorage.setItem(vaultKey, JSON.stringify({
    moat_balance: 0, last_deposit_date: null, deposit_history: [],
    achieved_milestones: [], was_secure: false, last_secure_date: null,
    breach_acknowledged: false, repair_mode_active: false, ...vault,
    moat_target: data.moatTarget ?? vault.moat_target ?? 1000,
  }));
  if (data.debtName && data.debtBalance && data.debtBalance > 0) {
    const key = `${userId}_debts`;
    const debts = JSON.parse(safeLocalStorage.getItem(key) ?? '[]');
    // Stable id makes replay safe if a storage write fails partway through.
    const id = `onboarding-${userId}`;
    if (!debts.some((debt: { id: string }) => debt.id === id)) {
      const now = new Date().toISOString();
      safeLocalStorage.setItem(key, JSON.stringify([...debts, {
        id, user_id: userId, name: data.debtName, balance: data.debtBalance,
        interest_rate: data.debtApr ?? 0, minimum_payment: data.debtMinPayment ?? 25,
        type: data.debtType || 'credit_card', created_at: now, updated_at: now,
      }]));
    }
  }
  // Debts and extra payment carried over from the public calculator.
  const moreDebts = (data.additionalDebts ?? []).filter(debt => debt?.name && debt.balance > 0);
  if (moreDebts.length) {
    const key = `${userId}_debts`;
    const debts = JSON.parse(safeLocalStorage.getItem(key) ?? '[]');
    const now = new Date().toISOString();
    // Stable ids keep a replay from adding the same debt twice.
    const missing = moreDebts
      .map((debt, index) => ({
        id: `onboarding-${userId}-${index + 2}`, user_id: userId, name: debt.name, balance: debt.balance,
        interest_rate: debt.apr ?? 0, minimum_payment: debt.minimumPayment || 25,
        type: 'credit_card', created_at: now, updated_at: now,
      }))
      .filter(debt => !debts.some((existing: { id: string }) => existing.id === debt.id));
    if (missing.length) safeLocalStorage.setItem(key, JSON.stringify([...debts, ...missing]));
  }
  if (cleanPlanExtra(data.planExtra) > 0) {
    safeLocalStorage.setItem(`${userId}_${PLAN_EXTRA_KEY}`, JSON.stringify(cleanPlanExtra(data.planExtra)));
  }
  safeLocalStorage.removeItem(pendingKey);
}