import { expect, test } from "vitest";
import { alignDraftToStrategy, debtExtraFloor, keepDebtExtra, parseStrategy, strategyTarget } from "@/lib/api/draftBudgetStrategy";

const assertEquals = (actual: unknown, expected: unknown) => expect(actual).toEqual(expected);

const debts = [
  { name: "Best Egg Loan", balance: 14000, interestRate: 12 },
  { name: "Amex", balance: 3500, interestRate: 23.99 },
  { name: "Chase Freedom", balance: 2800, interestRate: 19.49 },
  { name: "Paid card", balance: 0, interestRate: 29 },
];

test("Snowball targets the smallest balance, Avalanche the highest APR", () => {
  assertEquals(strategyTarget(debts, "Snowball")?.name, "Chase Freedom");
  assertEquals(strategyTarget(debts, "Avalanche")?.name, "Amex");
  assertEquals(strategyTarget([], "Snowball"), null);
  assertEquals(parseStrategy("anything else"), "Snowball");
});

test("the extra debt line is renamed to the strategy target and names the strategy", () => {
  const draft = {
    summary: "Budget drafted.",
    allocations: [
      { expenseId: "e1", name: "Amex", category: "Debt Payments", suggestedAmount: 90, reasoning: "Minimum." },
      { expenseId: "new", name: "Extra Amex Payment", category: "Debt Payments", suggestedAmount: 40, reasoning: "High APR." },
      { expenseId: "new", name: "Additional debt payment", category: "Debt", suggestedAmount: 24, reasoning: "More." },
      { expenseId: "new", name: "Emergency Fund / Savings", category: "Savings", suggestedAmount: 500, reasoning: "Safety net." },
    ],
  };
  const aligned = alignDraftToStrategy(draft, debts, "Snowball");
  const extras = aligned.allocations.filter((a) => a.name.startsWith("Extra"));
  assertEquals(extras.length, 1);
  assertEquals(extras[0]!.name, "Extra Chase Freedom Payment");
  assertEquals(extras[0]!.category, "Debt Payments");
  assertEquals(extras[0]!.suggestedAmount, 64);
  assertEquals(extras[0]!.reasoning.includes("Snowball"), true);
  assertEquals(aligned.summary.includes("Snowball") && aligned.summary.includes("Chase Freedom"), true);
  // Existing minimum-payment lines and savings are untouched.
  assertEquals(aligned.allocations.length, 3);
  assertEquals(aligned.allocations[0]!.suggestedAmount, 90);
});

const lines = [
  { id: "r", name: "Rent", category: "Housing", currentAmount: 1000 },
  { id: "g", name: "Groceries", category: "Food", currentAmount: 300 },
  { id: "x", name: "Extra Amex Payment", category: "Debt Payments", currentAmount: 100 },
  { id: "p", name: "Paycheck", category: "Income", currentAmount: 2000, isIncome: true },
];
const alloc = (expenseId: string, name: string, category: string, suggestedAmount: number) =>
  ({ expenseId, name, category, suggestedAmount, reasoning: "Because." });
const amount = (d: { allocations: { name: string; suggestedAmount: number }[] }, name: string) =>
  d.allocations.find((a) => a.name === name)?.suggestedAmount;

test("the floor is unassigned income plus existing extra debt lines", () => {
  assertEquals(debtExtraFloor(2000, lines), 700);
  assertEquals(debtExtraFloor(1000, lines), 100);
});

test("money already going to debt is kept; savings only gets what is beyond it", () => {
  // The model sent 10% to debt and the rest to savings, and raised groceries.
  const draft = {
    summary: "Budget drafted.",
    allocations: [
      alloc("r", "Rent", "Housing", 1000),
      alloc("g", "Groceries", "Food", 350),
      alloc("x", "Extra Amex Payment", "Debt Payments", 100),
      alloc("new", "Extra Chase Freedom Payment", "Debt Payments", 55),
      alloc("new", "Emergency Fund / Savings", "Savings", 495),
    ],
  };
  const kept = keepDebtExtra(draft, debts, "Snowball", 2000, lines, 700);
  assertEquals(amount(kept, "Extra Chase Freedom Payment"), 600);
  assertEquals(amount(kept, "Extra Amex Payment"), 100);
  assertEquals(amount(kept, "Emergency Fund / Savings"), undefined);
  assertEquals(amount(kept, "Groceries"), 300);
  assertEquals(kept.allocations.reduce((s, a) => s + a.suggestedAmount, 0), 2000);
  assertEquals(kept.summary.includes("I kept the $700 a month already going to debt beyond minimums"), true);
  assertEquals(kept.summary.includes("Snowball"), true);
});

test("a draft that already keeps the debt money is left alone", () => {
  const draft = {
    summary: "Budget drafted.",
    allocations: [
      alloc("g", "Groceries", "Food", 200),
      alloc("new", "Extra Chase Freedom Payment", "Debt Payments", 610),
      alloc("new", "Emergency Fund / Savings", "Savings", 90),
    ],
  };
  assertEquals(keepDebtExtra(draft, debts, "Snowball", 2000, lines, 700), draft);
});

test("when fixed bills leave less, the coach says so plainly", () => {
  const draft = {
    summary: "Budget drafted.",
    allocations: [
      alloc("r", "Rent", "Housing", 1500),
      alloc("g", "Groceries", "Food", 300),
      alloc("x", "Extra Amex Payment", "Debt Payments", 100),
      alloc("new", "Emergency Fund / Savings", "Savings", 100),
    ],
  };
  const kept = keepDebtExtra(draft, debts, "Snowball", 2000, lines, 700);
  assertEquals(amount(kept, "Rent"), 1500);
  assertEquals(amount(kept, "Extra Chase Freedom Payment"), 100);
  assertEquals(amount(kept, "Emergency Fund / Savings"), undefined);
  const extra = kept.allocations.find((a) => a.name === "Extra Chase Freedom Payment")!;
  assertEquals(extra.reasoning.includes("$700 a month was going to debt beyond minimums, but your fixed bills now leave $200 for it, $500 less than before."), true);
  assertEquals(kept.summary.includes("Your fixed bills leave $200 a month for debt beyond minimums, down from $700 before this draft."), true);
});
