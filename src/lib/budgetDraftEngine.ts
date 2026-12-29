import { parseLocalDate } from '@/lib/dateUtils';
import { invokeApi } from '@/lib/apiInvoke';
import type { Expense } from "@/hooks/useLocalExpenses";
import type { Transaction } from "@/hooks/useLocalTransactions";
import { strategyTargetDebt, strategyReason, type PayoffStrategy } from "@/lib/strategyTarget";
import { isExtraDebtPaymentLine, monthlyDebtExtra } from "@/lib/budgetMath";

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export interface BudgetAllocation {
  expenseId: string;
  name: string;
  category: string;
  suggestedAmount: number;
  reasoning: string;
}

export interface BudgetDraft {
  allocations: BudgetAllocation[];
  summary: string;
}

interface DraftBudgetInput {
  income: number;
  expenses: Expense[];
  debts: Array<{ name: string; balance: number; interest_rate: number; minimum_payment: number }>;
  transactions: Transaction[];
  subscriptions: Array<{ name: string; amount: number; billing_cycle: string; next_billing_date?: string | undefined; is_active: boolean }>;
  /** The payoff strategy the user chose; the extra payment goes to its next debt. */
  strategy?: PayoffStrategy | undefined;
}

/**
 * Local rule-based budget draft engine (used when user is not authenticated / demo mode).
 * Follows the same rules as the AI edge function but without an API call.
 */
export function generateLocalDraft(input: DraftBudgetInput): BudgetDraft {
  const { income, expenses, debts, transactions, subscriptions } = input;
  const strategy: PayoffStrategy = input.strategy === 'Avalanche' ? 'Avalanche' : 'Snowball';
  const allocations: BudgetAllocation[] = [];
  let remaining = income;

  // Calculate 3-month category averages from transactions
  const now = new Date();
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const recentOutflows = transactions.filter((t) => {
    if (t.flow !== "out") return false;
    const d = parseLocalDate(t.date);
    return d >= threeMonthsAgo && d <= now;
  });

  const categoryTotals: Record<string, number> = {};
  recentOutflows.forEach((t) => {
    const cat = t.category || "Other";
    categoryTotals[cat] = (categoryTotals[cat] || 0) + t.amount;
  });
  const monthsElapsed = Math.max(1, Math.min(3, (now.getTime() - threeMonthsAgo.getTime()) / (30 * 24 * 60 * 60 * 1000)));
  const categoryAverages: Record<string, number> = {};
  Object.entries(categoryTotals).forEach(([cat, total]) => {
    categoryAverages[cat] = Math.round(total / monthsElapsed);
  });

  // Upcoming bills within 14 days
  const fourteenDays = 14 * 24 * 60 * 60 * 1000;
  const upcomingBills = subscriptions
    .filter((s) => {
      if (!s.is_active || !s.next_billing_date) return false;
      const d = parseLocalDate(s.next_billing_date);
      return d >= now && d.getTime() <= now.getTime() + fourteenDays;
    })
    .map((s) => ({
      name: s.name,
      amount: s.amount,
      daysUntilDue: Math.ceil((parseLocalDate(s.next_billing_date!).getTime() - now.getTime()) / (24 * 60 * 60 * 1000)),
    }));

  // Fixed categories that get priority
  const fixedCategories = ["Housing", "Utilities", "Insurance", "Insurance & Healthcare", "Transportation", "Debt Payments"];

  // Spending history per budget line: transactions linked to a line count for
  // that line only, so lines in the same category never repeat one total.
  const lineTotals: Record<string, number> = {};
  const linkedCategoryTotals: Record<string, number> = {};
  recentOutflows.forEach((t) => {
    if (!t.expense_id) return;
    lineTotals[t.expense_id] = (lineTotals[t.expense_id] || 0) + t.amount;
    const cat = t.category || "Other";
    linkedCategoryTotals[cat] = (linkedCategoryTotals[cat] || 0) + t.amount;
  });

  const expenseItems = expenses.filter((e) => !e.is_income);
  const plannedByCategory: Record<string, number> = {};
  const countByCategory: Record<string, number> = {};
  expenseItems.forEach((e) => {
    plannedByCategory[e.category] = (plannedByCategory[e.category] || 0) + (e.amount || 0);
    countByCategory[e.category] = (countByCategory[e.category] || 0) + 1;
  });

  const lineAverage = (e: Expense): number => {
    const linked = lineTotals[e.id];
    if (linked && linked > 0) return Math.round(linked / monthsElapsed);
    // Unlinked category history is shared across that category's lines by planned share
    const unlinked = (categoryTotals[e.category] || 0) - (linkedCategoryTotals[e.category] || 0);
    if (unlinked <= 0) return 0;
    const planned = plannedByCategory[e.category] || 0;
    const share = planned > 0 ? (e.amount || 0) / planned : 1 / (countByCategory[e.category] || 1);
    return Math.round((unlinked / monthsElapsed) * share);
  };

  // 1. Allocate existing expenses
  const drafts = expenseItems.map((e) => {
    const isFixed = fixedCategories.includes(e.category);
    const avg = lineAverage(e);
    const upcomingBill = upcomingBills.find((b) => b.name.toLowerCase().includes(e.name.toLowerCase()));

    let suggested = e.amount;
    let reasoning = "";

    if (upcomingBill) {
      suggested = Math.max(e.amount, upcomingBill.amount);
      reasoning = `${e.name} is due in ${upcomingBill.daysUntilDue} day${upcomingBill.daysUntilDue !== 1 ? "s" : ""}, so it is prioritized to avoid late fees.`;
    } else if (isFixed) {
      suggested = e.amount > 0 ? e.amount : avg;
      reasoning = `Fixed bill kept at your planned amount.`;
    } else if (avg > 0) {
      suggested = avg;
      reasoning = `Based on your 3-month average of $${avg}/mo for ${e.name}.`;
    } else if (e.amount > 0) {
      suggested = e.amount;
      reasoning = `Kept at your current planned amount.`;
    } else {
      suggested = 0;
      reasoning = `No spending history yet, so this starts at $0.`;
    }

    return { e, isFlexible: !isFixed && !upcomingBill, suggested: Math.round(suggested), reasoning };
  });

  // Never plan more than the income: trim flexible lines proportionally first,
  // then every line if fixed bills alone exceed income.
  const fitToIncome = (pool: typeof drafts, budget: number) => {
    const total = pool.reduce((sum, d) => sum + d.suggested, 0);
    if (total <= budget || total <= 0) return;
    const factor = Math.max(0, budget) / total;
    pool.forEach((d) => {
      d.suggested = Math.floor(d.suggested * factor);
      d.reasoning = `${d.reasoning} Trimmed so your plan fits your income.`;
    });
  };
  const fixedTotal = drafts.filter((d) => !d.isFlexible).reduce((sum, d) => sum + d.suggested, 0);
  fitToIncome(drafts.filter((d) => d.isFlexible), income - fixedTotal);
  fitToIncome(drafts, income);

  // The budget part of the shared "going to debt beyond minimums" number
  // before this draft (leftover plus extra debt payment lines). Accepting the
  // draft must never lower it; the saved plan extra sits on top, untouched.
  const targetDebt = strategyTargetDebt(debts, strategy);
  const debtFloor = targetDebt ? monthlyDebtExtra(income, expenses, 0).total : 0;
  const plannedTotal = () => drafts.reduce((sum, d) => sum + d.suggested, 0);
  const keptExtra = drafts
    .filter((d) => isExtraDebtPaymentLine(d.e))
    .reduce((sum, d) => sum + d.suggested, 0);
  const needed = Math.max(0, debtFloor - keptExtra);

  // Flexible lines the history pushed above the user's plan give that raise
  // back before the debt money shrinks. Only fixed bills may cut into it.
  const gap = needed - (income - plannedTotal());
  if (gap > 0) {
    const raised = drafts.filter((d) => d.isFlexible && d.suggested > (d.e.amount || 0));
    const totalRaise = raised.reduce((sum, d) => sum + d.suggested - (d.e.amount || 0), 0);
    const giveBack = Math.min(gap, totalRaise);
    if (giveBack > 0) {
      raised.forEach((d) => {
        const raise = d.suggested - (d.e.amount || 0);
        d.suggested -= Math.min(raise, Math.ceil((raise * giveBack) / totalRaise));
        d.reasoning = `${d.reasoning} Held closer to your plan so your extra debt payment does not shrink.`;
      });
    }
  }

  drafts.forEach((d) => {
    remaining -= d.suggested;
    allocations.push({
      expenseId: d.e.id,
      name: d.e.name,
      category: d.e.category,
      suggestedAmount: d.suggested,
      reasoning: d.reasoning,
    });
  });

  // 2. Extra debt payment, sent to the debt the user's chosen strategy targets
  // next, so the coach, dashboard and payoff plan agree. It first keeps what
  // was already going to debt beyond minimums, then adds 10% of the surplus
  // beyond that. The line name starts with "Extra" in Debt Payments, which is
  // what the shared debt number in budgetMath counts as an extra debt payment.
  const available = Math.max(0, remaining);
  const kept = Math.min(needed, available);
  const bonus = targetDebt ? Math.floor((available - kept) * 0.1) : 0;
  const extraDebtPayment = targetDebt ? Math.floor(kept + bonus) : 0;
  const shortBy = Math.max(0, Math.round(needed - kept));
  const targets = targetDebt
    ? `Your ${strategy} plan targets ${targetDebt.name} next (${strategyReason(strategy)}).`
    : "";

  if (targetDebt && extraDebtPayment > 0) {
    remaining -= extraDebtPayment;
    let why = "Putting 10% of your surplus here moves your debt-free date closer.";
    if (shortBy > 0) {
      why = `${usd(debtFloor)} a month was going to debt beyond minimums, but your fixed bills now leave ${usd(keptExtra + extraDebtPayment)} for it, ${usd(shortBy)} less than before.`;
    } else if (needed > 0) {
      why = `This keeps the ${usd(needed)} a month that was already going to debt beyond minimums${bonus > 0 ? `, plus ${usd(bonus)} more from your surplus` : ""}, so your debt-free date does not slip.`;
    }
    allocations.push({
      expenseId: "new",
      name: `Extra ${targetDebt.name} Payment`,
      category: "Debt Payments",
      suggestedAmount: extraDebtPayment,
      reasoning: `${targets} ${why}`,
    });
  }

  // 3. Only money beyond the debt amount goes to savings or the emergency fund
  if (remaining > 0) {
    allocations.push({
      expenseId: "new",
      name: "Emergency Fund / Savings",
      category: "Savings",
      suggestedAmount: Math.floor(remaining),
      reasoning: `${usd(Math.floor(remaining))} left after your bills and debt payments. Building your safety net is a strong use of surplus dollars.`,
    });
    remaining = 0;
  }

  // Build summary
  const totalAllocated = allocations.reduce((s, a) => s + a.suggestedAmount, 0);
  const nextDebt = targetDebt ? `${targetDebt.name}, the next debt in your ${strategy} plan (${strategyReason(strategy)})` : "";
  let debtNote = "";
  if (targetDebt && shortBy > 0) {
    debtNote = ` Your fixed bills leave ${usd(keptExtra + extraDebtPayment)} a month for debt beyond minimums, down from ${usd(debtFloor)} before this draft.${extraDebtPayment > 0 ? ` It goes to ${nextDebt}.` : ""}`;
  } else if (targetDebt && extraDebtPayment > 0 && needed > 0) {
    debtNote = ` I've kept the ${usd(needed)} a month already going to debt beyond minimums${bonus > 0 ? ` and added ${usd(bonus)} more` : ""}, pointed at ${nextDebt}.`;
  } else if (targetDebt && extraDebtPayment > 0) {
    debtNote = ` I've directed 10% of your surplus to ${nextDebt}.`;
  }
  const billNote = upcomingBills.length > 0
    ? ` ${upcomingBills.length} bill${upcomingBills.length !== 1 ? "s" : ""} due soon, and those are prioritized.`
    : "";

  return {
    allocations,
    summary: `I've allocated $${totalAllocated.toLocaleString("en-US")} of your $${income.toLocaleString("en-US")} income across ${allocations.length} categories using your spending history and upcoming bills.${debtNote}${billNote}`,
  };
}

export async function generateBudgetDraft(input: DraftBudgetInput, isAuthenticated = true): Promise<BudgetDraft> {
  // Use local fallback for unauthenticated/demo users
  if (!isAuthenticated) {
    // Small delay to simulate processing
    await new Promise((r) => setTimeout(r, 800));
    return generateLocalDraft(input);
  }

  const { data, error } = await invokeApi("draft-budget", {
    body: {
      income: input.income,
      expenses: input.expenses.map((e) => ({
        id: e.id,
        name: e.name,
        category: e.category,
        currentAmount: e.amount,
        isIncome: e.is_income,
      })),
      strategy: input.strategy === 'Avalanche' ? 'Avalanche' : 'Snowball',
      debts: input.debts.map((d) => ({
        name: d.name,
        balance: d.balance,
        interestRate: d.interest_rate,
        minimumPayment: d.minimum_payment,
      })),
      transactions: input.transactions.slice(-300).map((t) => ({
        date: t.date,
        amount: t.amount,
        category: t.category,
        flow: t.flow,
      })),
      subscriptions: input.subscriptions.map((s) => ({
        name: s.name,
        amount: s.amount,
        billing_cycle: s.billing_cycle,
        next_billing_date: s.next_billing_date,
        is_active: s.is_active,
      })),
    },
  });

  if (error) {
    throw new Error(error.message || "Failed to generate budget draft");
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data as BudgetDraft;
}
