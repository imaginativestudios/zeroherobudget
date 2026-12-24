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
  return sorted[0] ?? null;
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
  const firstReasoning = extras[0]?.reasoning || "";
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

export interface ExistingLine {
  id: string;
  name: string;
  category: string;
  currentAmount: number;
  isIncome?: boolean;
}

const FIXED = ["Housing", "Utilities", "Insurance", "Insurance & Healthcare", "Transportation", "Debt Payments"];
const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const amountOf = (a: CoachAllocation) => Math.max(0, Number(a.suggestedAmount) || 0);
const isExistingExtra = (l: ExistingLine) =>
  !l.isIncome && l.category === "Debt Payments" && /^extra\b/i.test((l.name || "").trim());

/** Budget part of the app's shared debt number: unassigned income plus extra debt payment lines. */
export function debtExtraFloor(income: number, existing: ExistingLine[]): number {
  const spend = existing.filter((l) => !l.isIncome);
  const planned = spend.reduce((sum, l) => sum + (Number(l.currentAmount) || 0), 0);
  const extras = spend.filter(isExistingExtra).reduce((sum, l) => sum + (Number(l.currentAmount) || 0), 0);
  return Math.max(0, (Number(income) || 0) - planned) + extras;
}

/**
 * Accepting the draft never lowers the money already going to debt beyond
 * minimums. Any shortfall is taken back from new lines (savings first), then
 * from flexible lines the model raised above the user's plan. If fixed bills
 * still leave less, the reasoning and summary say so plainly.
 */
export function keepDebtExtra(
  draft: { allocations: CoachAllocation[]; summary: string },
  debts: CoachDebt[],
  strategy: PayoffStrategy,
  income: number,
  existing: ExistingLine[],
  floor: number,
): { allocations: CoachAllocation[]; summary: string } {
  const target = strategyTarget(debts, strategy);
  if (!target || !(floor > 0)) return draft;
  const allocations = draft.allocations.map((a) => ({ ...a }));
  const byId = new Map(existing.map((l) => [l.id, l]));
  const suggested = new Map<string, CoachAllocation>();
  allocations.forEach((a) => { if (byId.has(a.expenseId)) suggested.set(a.expenseId, a); });
  const after = (l: ExistingLine) =>
    suggested.has(l.id) ? amountOf(suggested.get(l.id)!) : Number(l.currentAmount) || 0;

  const spend = existing.filter((l) => !l.isIncome);
  const isNew = (a: CoachAllocation) => !byId.has(a.expenseId);
  let extra = allocations.find((a) => isNew(a) && a.category === "Debt Payments" && /^extra\b/i.test(a.name));
  const debtAfter = () => {
    const planned = spend.reduce((sum, l) => sum + after(l), 0) +
      allocations.filter(isNew).reduce((sum, a) => sum + amountOf(a), 0);
    return Math.max(0, income - planned) +
      spend.filter(isExistingExtra).reduce((sum, l) => sum + after(l), 0) +
      (extra ? amountOf(extra) : 0);
  };

  let gap = Math.round(floor - debtAfter());
  if (gap <= 0) return draft;

  const move = (from: CoachAllocation, limit: number) => {
    const take = Math.min(gap, limit);
    if (take <= 0) return;
    from.suggestedAmount = amountOf(from) - take;
    if (!extra) {
      extra = { expenseId: "new", name: extraLineName(target.name), category: "Debt Payments", suggestedAmount: 0, reasoning: "" };
      allocations.push(extra);
    }
    extra.suggestedAmount = amountOf(extra) + take;
    gap -= take;
  };

  const savingsFirst = (a: CoachAllocation) => (/sav|emergency/i.test(`${a.name} ${a.category}`) ? 0 : 1);
  allocations
    .filter((a) => isNew(a) && a !== extra)
    .sort((a, b) => savingsFirst(a) - savingsFirst(b))
    .forEach((a) => move(a, amountOf(a)));
  allocations
    .filter((a) => byId.has(a.expenseId) && !byId.get(a.expenseId)!.isIncome && !FIXED.includes(byId.get(a.expenseId)!.category))
    .forEach((a) => {
      const raise = amountOf(a) - (Number(byId.get(a.expenseId)!.currentAmount) || 0);
      if (raise > 0 && gap > 0) {
        move(a, raise);
        a.reasoning = `${a.reasoning} Held closer to your plan so your extra debt payment does not shrink.`;
      }
    });

  const now = debtAfter();
  const targets = `Your ${strategy} plan targets ${target.name} next (${strategyReason(strategy)}).`;
  const note = gap > 0
    ? `${usd(floor)} a month was going to debt beyond minimums, but your fixed bills now leave ${usd(now)} for it, ${usd(gap)} less than before.`
    : `This keeps the ${usd(floor)} a month that was already going to debt beyond minimums, so your debt-free date does not slip.`;
  if (extra) extra.reasoning = `${targets} ${note}`;
  const summaryNote = gap > 0
    ? `Your fixed bills leave ${usd(now)} a month for debt beyond minimums, down from ${usd(floor)} before this draft.`
    : `I kept the ${usd(floor)} a month already going to debt beyond minimums, pointed at ${target.name}, the next debt in your ${strategy} plan (${strategyReason(strategy)}). Only money beyond that goes to savings.`;
  return {
    allocations: allocations.filter((a) => !isNew(a) || amountOf(a) > 0),
    summary: `${String(draft.summary || "")} ${summaryNote}`.trim(),
  };
}
