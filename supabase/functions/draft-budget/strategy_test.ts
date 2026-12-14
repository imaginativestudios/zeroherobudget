import { assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { alignDraftToStrategy, parseStrategy, strategyTarget } from "./strategy.ts";

const debts = [
  { name: "Best Egg Loan", balance: 14000, interestRate: 12 },
  { name: "Amex", balance: 3500, interestRate: 23.99 },
  { name: "Chase Freedom", balance: 2800, interestRate: 19.49 },
  { name: "Paid card", balance: 0, interestRate: 29 },
];

Deno.test("Snowball targets the smallest balance, Avalanche the highest APR", () => {
  assertEquals(strategyTarget(debts, "Snowball")?.name, "Chase Freedom");
  assertEquals(strategyTarget(debts, "Avalanche")?.name, "Amex");
  assertEquals(strategyTarget([], "Snowball"), null);
  assertEquals(parseStrategy("anything else"), "Snowball");
});

Deno.test("the extra debt line is renamed to the strategy target and names the strategy", () => {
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
  assertEquals(extras[0].name, "Extra Chase Freedom Payment");
  assertEquals(extras[0].category, "Debt Payments");
  assertEquals(extras[0].suggestedAmount, 64);
  assertEquals(extras[0].reasoning.includes("Snowball"), true);
  assertEquals(aligned.summary.includes("Snowball") && aligned.summary.includes("Chase Freedom"), true);
  // Existing minimum-payment lines and savings are untouched.
  assertEquals(aligned.allocations.length, 3);
  assertEquals(aligned.allocations[0].suggestedAmount, 90);
});
