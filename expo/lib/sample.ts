import { type Data, newId } from "./plan";

const at = (now: Date, daysAgo: number, hour: number) =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, 15).toISOString();

/** A believable household part-way through the month, so every figure has something in it before any setup. */
export function sampleData(now: Date = new Date()): Data {
  const line = (name: string, category: string, amount: number, is_income = false) => ({ id: newId(), name, category, amount, is_income });
  const debts = [
    { id: newId(), name: "Store card", balance: 640, interest_rate: 27.49, minimum_payment: 35, type: "credit_card", _orig: 1900 },
    { id: newId(), name: "Chase Sapphire", balance: 4280, interest_rate: 24.99, minimum_payment: 128, type: "credit_card", _orig: 5600 },
    { id: newId(), name: "Student loan", balance: 8900, interest_rate: 5.5, minimum_payment: 96, type: "student", _orig: 12400 },
    { id: newId(), name: "Honda Civic loan", balance: 11450, interest_rate: 6.9, minimum_payment: 342, type: "auto", _orig: 18000 },
  ];
  const t = (daysAgo: number, hour: number, description: string, category: string, amount: number, kind: "expense" | "income" = "expense", debtId?: string) => ({
    id: newId(),
    description,
    category,
    amount,
    kind,
    date: at(now, daysAgo, hour),
    ...(debtId ? { debtId, applied: amount } : {}),
  });
  return {
    sample: true,
    strategy: "Snowball",
    lines: [
      line("Paycheck", "Salary / Wages", 3900, true),
      line("Rent", "Rent / Mortgage", 1450),
      line("Electric", "Electric", 110),
      line("Internet", "Internet", 65),
      line("Phone", "Phone", 70),
      line("Gas", "Gas / Fuel", 160),
      line("Car insurance", "Car Insurance", 120),
      line("Groceries", "Groceries", 520),
      line("Eating out", "Restaurants / Takeout", 140),
      line("Streaming", "Subscriptions", 45),
      line("Emergency fund", "Emergency Fund", 100),
      line("Store card minimum", "Debt Payments", 35),
      line("Chase Sapphire minimum", "Debt Payments", 128),
      line("Student loan payment", "Debt Payments", 96),
      line("Honda Civic loan payment", "Debt Payments", 342),
      line("Extra Store card Payment", "Debt Payments", 150),
    ],
    debts,
    transactions: [
      t(0, 8, "Corner Coffee", "Restaurants / Takeout", 6.4),
      t(1, 18, "Kroger", "Groceries", 84.12),
      t(2, 9, "Store card payment", "Debt Payments", 185, "expense", debts[0]?.id),
      t(3, 17, "Shell", "Gas / Fuel", 41.8),
      t(5, 12, "Chase Sapphire payment", "Debt Payments", 128, "expense", debts[1]?.id),
      t(6, 19, "Thai Basil", "Restaurants / Takeout", 38.5),
      t(8, 10, "Aldi", "Groceries", 67.3),
      t(9, 7, "Paycheck", "Salary / Wages", 1950, "income"),
      t(11, 16, "Duke Energy", "Electric", 104.66),
      t(13, 11, "Netflix", "Subscriptions", 15.49),
      t(15, 18, "Costco", "Groceries", 132.07),
      t(17, 9, "Honda Civic loan payment", "Debt Payments", 342, "expense", debts[3]?.id),
      t(20, 13, "Shell", "Gas / Fuel", 39.25),
      t(23, 7, "Paycheck", "Salary / Wages", 1950, "income"),
    ],
  };
}
