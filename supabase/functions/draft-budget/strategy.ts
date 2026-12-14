// The budget coach sends extra debt money to the debt the user's chosen payoff
// strategy targets next, in the same order the app's payoff simulation uses
// (src/lib/strategyTarget.ts): Snowball is smallest balance first, Avalanche is
// highest APR first.

export type PayoffStrategy = "Snowball" | "Avalanche";

export interface CoachDebt {
  name: string;
  balance: number;
  interestRate: number;
}

export interface CoachAllocation {
  expenseId: string;
  name: string;
  category: string;
  suggestedAmount: number;
  reasoning: string;
}

export const parseStrategy = (value: unknown): PayoffStrategy =>
  value === "Avalanche" ? "Avalanche" : "Snowball";

export const strategyReason = (strategy: PayoffStrategy): string =>
  strategy === "Avalanche" ? "highest interest rate first" : "smallest balance first";

export function strategyTarget(debts: CoachDebt[], strategy: PayoffStrategy): CoachDebt | null {
  const active = (debts || []).filter((d) => Number(d?.balance) > 0);
  if (!active.length) return null;
  const sorted = [...active].sort(strategy === "Avalanche"
    ? (a, b) => b.interestRate - a.interestRate || a.balance - b.balance
    : (a, b) => a.balance - b.balance || b.interestRate - a.interestRate);
  return sorted[0];
}

/** The app counts a Debt Payments line whose name starts with "Extra" as extra debt money. */
export const extraLineName = (debtName: string): string =>
  `Extra ${String(debtName || "debt").slice(0, 100)} Payment`;

const isExtraDebtLine = (a: CoachAllocation): boolean =>
  a.expenseId === "new" &&
  (/debt/i.test(a.category || "") || /^(extra|additional)\b.*\bpayment/i.test((a.name || "").trim()));

/**
 * Whatever the model returned, the new extra debt payment ends up as one line,
 * named for the strategy's target debt, with reasoning that names the strategy.
 */
export function alignDraftToStrategy(
  draft: { allocations: CoachAllocation[]; summary: string },
  debts: CoachDebt[],
  strategy: PayoffStrategy,
): { allocations: CoachAllocation[]; summary: string } {
  const target = strategyTarget(debts, strategy);
  const allocations = Array.isArray(draft.allocations) ? draft.allocations : [];
  const extras = allocations.filter(isExtraDebtLine);
  if (!target || extras.length === 0) return { allocations, summary: draft.summary };

  const amount = extras.reduce((sum, a) => sum + (Number(a.suggestedAmount) || 0), 0);
  const firstReasoning = extras[0].reasoning || "";
  const merged: CoachAllocation = {
    expenseId: "new",
    name: extraLineName(target.name),
    category: "Debt Payments",
    suggestedAmount: amount,
    reasoning: firstReasoning.includes(strategy) && firstReasoning.includes(target.name)
      ? firstReasoning
      : `Your ${strategy} plan targets ${target.name} next (${strategyReason(strategy)}), so your extra debt money goes here.`,
  };
  const rest = allocations.filter((a) => !isExtraDebtLine(a));
  const summary = String(draft.summary || "");
  return {
    allocations: [...rest, merged],
    summary: summary.includes(strategy) && summary.includes(target.name)
      ? summary
      : `${summary} Extra debt money goes to ${target.name}, the next debt in your ${strategy} plan (${strategyReason(strategy)}).`.trim(),
  };
}
