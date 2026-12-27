/** Onboarding debt types, using the keys CompactDebtRow maps to icons. */
export type OnboardingDebtType = 'credit_card' | 'auto' | 'mortgage' | 'student' | 'personal';

export const ONBOARDING_DEBT_TYPES: { value: OnboardingDebtType; label: string; placeholder: string }[] = [
  { value: 'credit_card', label: 'Credit card', placeholder: 'Chase Sapphire' },
  { value: 'auto', label: 'Auto loan', placeholder: 'Honda Civic loan' },
  { value: 'mortgage', label: 'Mortgage', placeholder: 'Home mortgage' },
  { value: 'student', label: 'Student loan', placeholder: 'Federal student loan' },
  { value: 'personal', label: 'Personal loan', placeholder: 'Personal loan' },
];

/** Cards (and debts with no type, which were saved as cards) have a minimum payment; loans have a monthly payment. */
export function isCardDebt(type?: string | null): boolean {
  const t = (type ?? '').toLowerCase();
  return t === '' || t === 'card' || t === 'credit_card';
}

/** Wording only; the stored field stays minimum_payment. */
export function paymentLabel(type: string | null | undefined, cardLabel: string, loanLabel: string): string {
  return isCardDebt(type) ? cardLabel : loanLabel;
}
