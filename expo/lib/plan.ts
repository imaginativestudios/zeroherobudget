import { monthlyDebtExtra, totalPlannedExpenses } from "./shared/budgetMath";
import { calculatePayoffPlan, type DebtItem, type PayoffPlan } from "./shared/debtCalculations";
import { type PayoffStrategy, strategyTargetDebt } from "./shared/strategyTarget";

export type Line = { id: string; name: string; category: string; amount: number; is_income: boolean };
export type Debt = {
  id: string;
  name: string;
  balance: number;
  interest_rate: number;
  minimum_payment: number;
  type: string;
  /** The balance when the debt was added, for progress. */
  _orig?: number;
};
export type Txn = {
  id: string;
  description: string;
  amount: number;
  kind: "expense" | "income";
  category: string;
  /** ISO time the money moved. */
  date: string;
  /** The debt a Debt Payments transaction pays down. */
  debtId?: string;
  /** How much of the amount came off that debt, so removing the transaction puts exactly that back. */
  applied?: number;
};
export type Data = { sample: boolean; strategy: PayoffStrategy; lines: Line[]; debts: Debt[]; transactions: Txn[] };

export const emptyData: Data = { sample: false, strategy: "Snowball", lines: [], debts: [], transactions: [] };

const toItem = (d: Debt): DebtItem => ({
  id: d.id,
  name: d.name,
  balance: Number(d.balance) || 0,
  apr: Number(d.interest_rate) || 0,
  min: Number(d.minimum_payment) || 0,
  type: d.type || "debt",
  _orig: d._orig,
});

export type Summary = {
  income: number;
  planned: number;
  /** Income not yet given to a budget item. */
  leftover: number;
  /** Monthly money going to debt beyond minimum payments: the website's one shared number. */
  extra: number;
  plan: PayoffPlan;
  /** Interest the extra saves against paying minimums only; null when either plan never clears. */
  interestSaved: number | null;
  target: Debt | null;
  owed: number;
  /** Share of the starting balances already paid, 0 to 1. */
  paidShare: number;
};

/** Every figure the screens show, from the budget and debts, using the website's own payoff and budget math. */
export function summarize(data: Data): Summary {
  const income = data.lines.reduce((sum, l) => (l.is_income ? sum + (Number(l.amount) || 0) : sum), 0);
  const planned = totalPlannedExpenses(data.lines);
  const debtExtra = monthlyDebtExtra(income, data.lines, 0);
  const items = data.debts.map(toItem);
  const plan = calculatePayoffPlan(items, debtExtra.total, data.strategy);
  const baseline = calculatePayoffPlan(items, 0, data.strategy);
  const owed = items.reduce((sum, d) => sum + Math.max(0, d.balance), 0);
  const start = data.debts.reduce((sum, d) => sum + Math.max(d._orig ?? d.balance, d.balance, 0), 0);
  return {
    income,
    planned,
    leftover: debtExtra.leftover,
    extra: debtExtra.total,
    plan,
    interestSaved: plan.clearsDebt && baseline.clearsDebt ? Math.max(0, baseline.totalInterest - plan.totalInterest) : null,
    target: strategyTargetDebt(data.debts, data.strategy),
    owed,
    paidShare: start > 0 ? Math.min(1, Math.max(0, (start - owed) / start)) : 0,
  };
}

/** Adds a transaction; a payment linked to a debt lowers that debt's balance, never below $0. */
export function addTransaction(data: Data, txn: Txn): Data {
  const debt = txn.kind === "expense" && txn.debtId ? data.debts.find((d) => d.id === txn.debtId) : undefined;
  if (!debt) {
    const { debtId: _debtId, applied: _applied, ...plain } = txn;
    return { ...data, transactions: [plain, ...data.transactions] };
  }
  const applied = Math.min(Math.max(0, txn.amount), Math.max(0, debt.balance));
  return {
    ...data,
    debts: data.debts.map((d) => (d.id === debt.id ? { ...d, balance: Math.round((d.balance - applied) * 100) / 100 } : d)),
    transactions: [{ ...txn, applied }, ...data.transactions],
  };
}

/** Removes a transaction and puts back what it took off a debt. */
export function removeTransaction(data: Data, id: string): Data {
  const txn = data.transactions.find((t) => t.id === id);
  if (!txn) return data;
  const back = txn.debtId ? (txn.applied ?? 0) : 0;
  return {
    ...data,
    debts: back ? data.debts.map((d) => (d.id === txn.debtId ? { ...d, balance: Math.round((d.balance + back) * 100) / 100 } : d)) : data.debts,
    transactions: data.transactions.filter((t) => t.id !== id),
  };
}

export function newId(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}
