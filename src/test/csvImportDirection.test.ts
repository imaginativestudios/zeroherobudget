import { describe, expect, it } from "vitest";
import { mapTransactionCsv, parseCsv, toCsv } from "@/lib/csvUtils";
import { applyMapping, autoMapColumns, parseCSVFile } from "@/lib/importUtils";
import { parseMoney, readDirection } from "@/lib/moneyDirection";

type Row = { description: string; amount: number; flow: "in" | "out" };

/** Import on the Transactions page. */
function viaTransactionsPage(csv: string, swap = false): Row[] {
  return mapTransactionCsv(parseCsv(csv), [], [], { swapDirection: swap }).map((t) => ({
    description: t.description,
    amount: t.amount,
    flow: t.flow,
  }));
}

/** The import wizard in Data management, with its automatic column matching. */
function viaWizard(csv: string, swap = false): Row[] {
  const { headers, rows } = parseCSVFile(csv);
  const mapping = autoMapColumns(headers, "transactions");
  return applyMapping(rows, headers, mapping, "transactions", { swapDirection: swap })
    .filter((r) => r.errors.length === 0)
    .map((r) => ({ description: r.data["description"], amount: r.data["amount"], flow: r.data["flow"] }));
}

const importers = [
  ["Transactions page import", viaTransactionsPage],
  ["Import wizard", viaWizard],
] as const;

// The two exports the app writes, built with the app's own CSV writer.
const transactionsPageExport = toCsv([
  ["date", "description", "amount", "category", "account", "flow", "expenseId", "notes"],
  ["2026-12-01", "Paycheck", "3900", "Salary / Wages", "Checking", "in", "", ""],
  ["2026-12-02", "Grocery store", "84.12", "Groceries", "Checking", "out", "", ""],
  ["2026-12-03", "Refund", "20", "Shopping", "Checking", "in", "", "returned shoes"],
  ["2026-12-04", "Rent", "1450", "Rent / Mortgage", "Checking", "out", "", ""],
]);
const dataManagementExport = toCsv([
  ["date", "description", "amount", "category", "flow", "notes"],
  ["2026-12-01", "Paycheck", "3900", "Salary / Wages", "in", ""],
  ["2026-12-02", "Grocery store", "84.12", "Groceries", "out", ""],
  ["2026-12-03", "Refund", "20", "Shopping", "in", ""],
  ["2026-12-04", "Rent", "1450", "Rent / Mortgage", "out", ""],
]);
const exported: Row[] = [
  { description: "Paycheck", amount: 3900, flow: "in" },
  { description: "Grocery store", amount: 84.12, flow: "out" },
  { description: "Refund", amount: 20, flow: "in" },
  { description: "Rent", amount: 1450, flow: "out" },
];

describe.each(importers)("money in or out: %s", (_name, run) => {
  it("brings back the Transactions page export exactly as it was", () => {
    expect(run(transactionsPageExport)).toEqual(exported);
  });

  it("brings back the Data management export exactly as it was", () => {
    expect(run(dataManagementExport)).toEqual(exported);
  });

  it("ignores direction values it does not recognize and uses the next rule", () => {
    const csv = [
      "Date,Description,Amount,Type",
      "2026-12-01,Coffee,-4.50,Sale",
      "2026-12-02,Card payment,200.00,Payment",
      "2026-12-03,Shoes,60.00,Debit",
    ].join("\n");
    expect(run(csv)).toEqual([
      { description: "Coffee", amount: 4.5, flow: "out" },
      { description: "Card payment", amount: 200, flow: "in" },
      { description: "Shoes", amount: 60, flow: "out" },
    ]);
  });

  it("reads a bank file with negative spending", () => {
    const csv = [
      "Date,Description,Amount",
      '2026-12-01,Payroll,"2,150.00"',
      "2026-12-02,Electric bill,-120.45",
      "2026-12-03,Gas station,-$45.10",
    ].join("\n");
    expect(run(csv)).toEqual([
      { description: "Payroll", amount: 2150, flow: "in" },
      { description: "Electric bill", amount: 120.45, flow: "out" },
      { description: "Gas station", amount: 45.1, flow: "out" },
    ]);
  });

  it("treats a file with only positive amounts as spending, except income rows", () => {
    const csv = [
      "Date,Description,Amount,Category",
      "2026-12-01,Grocery store,84.12,Groceries",
      "2026-12-02,Paycheck,3900.00,Income",
      "2026-12-03,Side job,150.00,Side Income",
      '2026-12-04,Rent,"1,450.00",Housing',
    ].join("\n");
    expect(run(csv)).toEqual([
      { description: "Grocery store", amount: 84.12, flow: "out" },
      { description: "Paycheck", amount: 3900, flow: "in" },
      { description: "Side job", amount: 150, flow: "in" },
      { description: "Rent", amount: 1450, flow: "out" },
    ]);
  });

  it("reads separate debit and credit columns, with amounts over 1,000", () => {
    const csv = [
      "Date,Description,Debit,Credit",
      '2026-12-01,Rent,"1,200.00",',
      '2026-12-02,Payroll,,"$2,500.00"',
      "2026-12-03,Coffee,4.50,",
    ].join("\n");
    expect(run(csv)).toEqual([
      { description: "Rent", amount: 1200, flow: "out" },
      { description: "Payroll", amount: 2500, flow: "in" },
      { description: "Coffee", amount: 4.5, flow: "out" },
    ]);
  });

  it("reads withdrawal and deposit columns the same way", () => {
    const csv = [
      "Date,Description,Withdrawal,Deposit",
      '2026-12-01,Car repair,"1,035.20",',
      '2026-12-02,Tax refund,,"1,800.00"',
    ].join("\n");
    expect(run(csv)).toEqual([
      { description: "Car repair", amount: 1035.2, flow: "out" },
      { description: "Tax refund", amount: 1800, flow: "in" },
    ]);
  });

  const cardFile = [
    "Date,Description,Amount",
    "2026-12-01,Restaurant,62.30",
    '2026-12-02,Laptop,"1,099.00"',
    "2026-12-05,Payment thank you,-500.00",
  ].join("\n");

  it("reads a card file with positive purchases backwards until the choice swaps it", () => {
    expect(run(cardFile).map((r) => r.flow)).toEqual(["in", "in", "out"]);
    expect(run(cardFile, true)).toEqual([
      { description: "Restaurant", amount: 62.3, flow: "out" },
      { description: "Laptop", amount: 1099, flow: "out" },
      { description: "Payment thank you", amount: 500, flow: "in" },
    ]);
  });

  it("leaves rows a direction or debit and credit column decided alone when swapping", () => {
    expect(run(transactionsPageExport, true)).toEqual(exported);
    const split = ["Date,Description,Debit,Credit", "2026-12-01,Rent,900.00,"].join("\n");
    expect(run(split, true)).toEqual([{ description: "Rent", amount: 900, flow: "out" }]);
  });

  it("reads amounts in parentheses as money out", () => {
    const csv = [
      "Date,Description,Amount",
      "2026-12-01,Bank fee,(20.00)",
      '2026-12-02,Insurance,"($1,240.50)"',
      "2026-12-03,Interest,3.15",
    ].join("\n");
    expect(run(csv)).toEqual([
      { description: "Bank fee", amount: 20, flow: "out" },
      { description: "Insurance", amount: 1240.5, flow: "out" },
      { description: "Interest", amount: 3.15, flow: "in" },
    ]);
  });
});

describe("shared amount and direction reading", () => {
  it("reads every money format the same way", () => {
    expect(parseMoney("1,200.00")).toBe(1200);
    expect(parseMoney("$45.10")).toBe(45.1);
    expect(parseMoney("(20.00)")).toBe(-20);
    expect(parseMoney("-$1,000")).toBe(-1000);
    expect(parseMoney("")).toBeNull();
    expect(parseMoney("n/a")).toBeNull();
  });

  it("recognizes only clear direction values", () => {
    for (const v of ["in", "Income", "CREDIT", "deposit"]) expect(readDirection(v)).toBe("in");
    for (const v of ["out", "Expense", "debit", "Withdrawal", "sale"]) expect(readDirection(v)).toBe("out");
    for (const v of ["", "Payment", "Groceries", "transfer"]) expect(readDirection(v)).toBeNull();
  });
});

describe("numbers with a percent sign or a unit", () => {
  it("a percent sign or a short unit around a number is ignored", async () => {
    const { parseMoney } = await import("@/lib/moneyDirection");
    expect(parseMoney("18.99%")).toBe(18.99);
    expect(parseMoney("1500 USD")).toBe(1500);
    expect(parseMoney("USD 1,500.00")).toBe(1500);
    expect(parseMoney("45.10 CR")).toBe(45.1);
    expect(parseMoney("45.10 DR")).toBe(-45.1);
    expect(parseMoney("-45.10 USD")).toBe(-45.1);
    expect(parseMoney("N/A")).toBeNull();
    expect(parseMoney("1e5")).toBeNull();
    expect(parseMoney("12 Main St")).toBeNull();
  });

  it("the wizard reads a percent APR and a balance with a unit", async () => {
    const { parseValue } = await import("@/lib/importUtils");
    expect(parseValue("18.99%", "number")).toBe(18.99);
    expect(parseValue("1500 USD", "number")).toBe(1500);
    expect(parseValue("$2,400.50", "number")).toBe(2400.5);
  });

  it("Budget and Debt strategy imports read the same formats", async () => {
    const { mapDebtCsv, mapExpenseCsv } = await import("@/lib/csvUtils");
    const [debt] = mapDebtCsv(parseCsv('name,type,balance,apr,min\nCard,credit_card,"$2,400.50",18.99%,"1,200"\n'));
    expect(debt).toMatchObject({ balance: 2400.5, apr: 18.99, min: 1200 });
    const [line] = mapExpenseCsv(parseCsv('name,planned,category\nRent,"$1,450.00",Housing\n'));
    expect(line?.planned).toBe(1450);
  });
});
