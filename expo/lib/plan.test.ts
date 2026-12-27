import { describe, expect, test } from "bun:test";

import { parseMoney } from "./format";
import { addTransaction, type Data, removeTransaction, summarize } from "./plan";

const base: Data = {
  sample: false,
  strategy: "Snowball",
  lines: [
    { id: "i", name: "Paycheck", category: "Salary / Wages", amount: 3000, is_income: true },
    { id: "r", name: "Rent", category: "Rent / Mortgage", amount: 2500, is_income: false },
    { id: "x", name: "Extra Visa Payment", category: "Debt Payments", amount: 100, is_income: false },
  ],
  debts: [
    { id: "visa", name: "Visa", balance: 500, interest_rate: 20, minimum_payment: 25, type: "credit_card", _orig: 1000 },
    { id: "car", name: "Car", balance: 9000, interest_rate: 6, minimum_payment: 300, type: "auto", _orig: 9000 },
  ],
  transactions: [],
};
const pay = (amount: number) => ({ id: "t", description: "Visa payment", amount, kind: "expense" as const, category: "Debt Payments", date: "2026-12-01T12:00:00Z", debtId: "visa" });

describe("money going to debt", () => {
  test("is the leftover plus extra debt payment lines", () => {
    const s = summarize(base);
    expect(s.leftover).toBe(400);
    expect(s.extra).toBe(500);
  });
  test("snowball targets the smallest balance, avalanche the highest rate", () => {
    expect(summarize(base).target?.id).toBe("visa");
    expect(summarize({ ...base, debts: base.debts.map((d) => (d.id === "car" ? { ...d, interest_rate: 29 } : d)), strategy: "Avalanche" }).target?.id).toBe("car");
  });
  test("progress is the share of the starting balances already paid", () => {
    expect(summarize(base).paidShare).toBeCloseTo(0.05, 5);
  });
});

describe("a payment linked to a debt", () => {
  test("lowers that debt's balance", () => {
    expect(addTransaction(base, pay(120)).debts[0]?.balance).toBe(380);
  });
  test("never takes the balance below $0", () => {
    const next = addTransaction(base, pay(800));
    expect(next.debts[0]?.balance).toBe(0);
    expect(next.transactions[0]?.applied).toBe(500);
  });
  test("removing it restores exactly what it took off", () => {
    expect(removeTransaction(addTransaction(base, pay(800)), "t").debts[0]?.balance).toBe(500);
  });
  test("income never touches a debt", () => {
    expect(addTransaction(base, { ...pay(100), kind: "income" }).debts[0]?.balance).toBe(500);
  });
});

describe("typed amounts", () => {
  test.each([["$1,200.50", 1200.5], ["35", 35], ["12,5", 12.5], [" 1 200 ", 1200], [".75", 0.75]])("%s", (text, value) => {
    expect(parseMoney(text)).toBe(value);
  });
  test.each(["", "abc", "12.3.4", "-5"])("refuses %s", (text) => {
    expect(parseMoney(text)).toBeNull();
  });
});
