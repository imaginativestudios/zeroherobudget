/** The website's budget groups and categories (src/lib/categoryRegistry.ts), by the same names, so data matches. */
export const groups: { name: string; income?: true; categories: string[] }[] = [
  { name: "Income", income: true, categories: ["Salary / Wages", "Side Income", "Freelance / Contract", "Investments / Dividends"] },
  { name: "Housing", categories: ["Rent / Mortgage", "Property Taxes", "Home Insurance", "Home Maintenance"] },
  { name: "Utilities", categories: ["Electric", "Water / Sewer", "Internet", "Phone"] },
  { name: "Transportation", categories: ["Car Payment", "Gas / Fuel", "Car Insurance", "Maintenance / Repairs", "Public Transportation"] },
  { name: "Food", categories: ["Groceries", "Restaurants / Takeout", "Coffee / Snacks"] },
  { name: "Health", categories: ["Health Insurance", "Medical / Doctor", "Pharmacy", "Gym / Fitness"] },
  { name: "Lifestyle", categories: ["Shopping", "Entertainment", "Hobbies", "Subscriptions"] },
  { name: "Financial", categories: ["Savings", "Investments", "Debt Payments", "Emergency Fund"] },
  { name: "Family / Personal", categories: ["Childcare", "Pets", "Personal Care"] },
  { name: "Children & Education", categories: ["Tuition / School Fees", "School Supplies", "Activities / Lessons"] },
  { name: "Other", categories: ["Gifts / Donations", "Travel", "Miscellaneous"] },
];

export const DEBT_PAYMENTS = "Debt Payments";

/** The group a category belongs to; a category the list does not know sits under Other. */
export function groupOf(category: string, isIncome: boolean): string {
  if (isIncome) return "Income";
  return groups.find((g) => !g.income && g.categories.includes(category))?.name ?? "Other";
}
