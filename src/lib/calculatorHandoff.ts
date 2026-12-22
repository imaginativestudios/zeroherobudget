import { safeSessionStorage } from '@/lib/safeStorage';

/**
 * Carries what a visitor typed into the public debt payoff calculator over to
 * onboarding. It lives in sessionStorage only: nothing is sent anywhere until
 * the visitor signs up, so the calculator's "not saved or sent to our servers"
 * line stays true.
 */
const KEY = 'zh_calculator_handoff';

export interface HandoffDebt {
  name: string;
  balance: number;
  apr: number;
  minimumPayment: number;
}

export interface CalculatorHandoff {
  debts: HandoffDebt[];
  extraPayment: number;
  hourlyPay: number | null;
  /** True once onboarding has pre-filled from it, so a refresh keeps the visitor's edits. */
  applied?: boolean | undefined;
}

interface CalculatorDebtInput {
  name: string;
  balance: number;
  apr: number;
  min: number;
}

const positive = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** Blank rows (no balance) are skipped; an unnamed debt keeps its row number as a name. */
export function toHandoffDebts(debts: CalculatorDebtInput[]): HandoffDebt[] {
  return debts
    .map((debt, index) => ({
      name: (debt.name ?? '').trim() || `Debt ${index + 1}`,
      balance: positive(debt.balance),
      apr: Math.min(100, positive(debt.apr)),
      minimumPayment: positive(debt.min),
    }))
    .filter(debt => debt.balance > 0);
}

export function saveCalculatorHandoff(debts: CalculatorDebtInput[], extraPayment: number, hourlyPay: number) {
  const handoff: CalculatorHandoff = {
    debts: toHandoffDebts(debts),
    extraPayment: positive(extraPayment),
    hourlyPay: positive(hourlyPay) || null,
  };
  if (handoff.debts.length === 0 && !handoff.extraPayment && !handoff.hourlyPay) {
    safeSessionStorage.removeItem(KEY);
    return;
  }
  safeSessionStorage.setItem(KEY, JSON.stringify(handoff));
}

export function readCalculatorHandoff(): CalculatorHandoff | null {
  try {
    const raw = safeSessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CalculatorHandoff>;
    return {
      debts: Array.isArray(parsed.debts)
        ? parsed.debts
            .map(debt => ({
              name: String(debt?.name ?? '').slice(0, 100),
              balance: positive(debt?.balance),
              apr: Math.min(100, positive(debt?.apr)),
              minimumPayment: positive(debt?.minimumPayment),
            }))
            .filter(debt => debt.name && debt.balance > 0)
            .slice(0, 10)
        : [],
      extraPayment: positive(parsed.extraPayment),
      hourlyPay: positive(parsed.hourlyPay) || null,
      applied: parsed.applied === true,
    };
  } catch {
    return null;
  }
}

export function markCalculatorHandoffApplied() {
  const handoff = readCalculatorHandoff();
  if (handoff && !handoff.applied) {
    safeSessionStorage.setItem(KEY, JSON.stringify({ ...handoff, applied: true }));
  }
}

export function clearCalculatorHandoff() {
  safeSessionStorage.removeItem(KEY);
}
