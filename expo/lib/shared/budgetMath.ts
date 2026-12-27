/**
 * Shared planned-budget math. The Budget page and every screen that shows
 * planned expenses or the leftover for debt use these, so the numbers match.
 * Only expense lines count; income lines never add to planned expenses.
 */
export interface BudgetLineLike {
  name?: string | undefined;
  category?: string | undefined;
  amount?: number | undefined;
  planned?: number | undefined;
  is_income?: boolean | undefined;
}

export const totalPlannedExpenses = (lines: BudgetLineLike[]): number =>
  lines.reduce(
    (sum, line) => (line.is_income ? sum : sum + (Number(line.planned ?? line.amount) || 0)),
    0,
  );

export const plannedLeftover = (income: number, lines: BudgetLineLike[]): number =>
  Math.max(0, (income || 0) - totalPlannedExpenses(lines));

/**
 * A budget line that sends extra money to a debt, on top of its minimum
 * payment. The budget coach creates these as "Extra <debt> Payment" in the
 * Debt Payments category, and a line the user adds the same way counts too.
 * Lines store no other marker, so the name is the rule.
 */
export const isExtraDebtPaymentLine = (line: BudgetLineLike): boolean =>
  !line.is_income && line.category === 'Debt Payments' && /^extra\b/i.test((line.name ?? '').trim());

export const extraDebtPaymentTotal = (lines: BudgetLineLike[]): number =>
  lines.reduce(
    (sum, line) => (isExtraDebtPaymentLine(line) ? sum + (Number(line.planned ?? line.amount) || 0) : sum),
    0,
  );

export interface DebtExtra {
  /** Income not yet assigned to any budget line. */
  leftover: number;
  /** Budget lines that are extra debt payments. */
  extraLines: number;
  /** Extra saved to the plan with Apply This Plan. */
  planExtra: number;
  /** The one number: monthly money going to debt beyond minimum payments. */
  total: number;
}

/**
 * Monthly amount going to debt beyond the minimum payments. Every screen that
 * shows money for debt, a payoff date or interest uses this, so they agree.
 */
export const monthlyDebtExtra = (income: number, lines: BudgetLineLike[], planExtra: unknown = 0): DebtExtra => {
  const leftover = plannedLeftover(income, lines);
  const extraLines = extraDebtPaymentTotal(lines);
  const saved = Math.round(Number(planExtra));
  const plan = Number.isFinite(saved) && saved > 0 ? saved : 0;
  return { leftover, extraLines, planExtra: plan, total: leftover + extraLines + plan };
};
