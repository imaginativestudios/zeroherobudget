export interface Account {
  id: string;
  name: string;
  type: 'checking' | 'savings' | 'credit' | 'cash' | 'investment';
  balance: number;
  isActive: boolean;
}

export interface Transaction {
  id: string;
  date: string; // ISO date string
  description: string;
  amount: number;
  category: string;
  accountId: string; // Account this transaction belongs to
  flow: 'in' | 'out'; // Money flowing in or out
  expenseId?: string | undefined; // Link to budget expense for comparison
  debtId?: string | undefined; // Link to debt for automatic balance updates
  notes?: string | undefined;
}

export interface MonthlyActuals {
  [expenseId: string]: number; // Total actual spending for each expense category
}