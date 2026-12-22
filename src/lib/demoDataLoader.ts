/**
 * Demo Data Loader
 * 
 * Loads comprehensive demo data for prospective customers.
 * Uses a fixed DEMO_USER_ID to isolate demo data from real users.
 * 
 * Real users who sign up get a completely fresh, empty state.
 */

import { v4 as uuidv4 } from 'uuid';
import { format, subDays, subMonths, startOfMonth, addDays } from 'date-fns';
import { DEMO_EXPENSES, DEMO_DEBTS, DEMO_ASSETS } from './constants';
import type { Transaction } from '@/types/transactions';
import { safeLocalStorage } from '@/lib/safeStorage';

// Fixed demo user ID - completely isolated from real authenticated users
export const DEMO_USER_ID = 'demo-hero-00000000';

// Helper to generate a consistent date for the current month
const getCurrentMonthDate = (day: number) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), day);
};

// Demo subscriptions - common services people recognize
export const DEMO_SUBSCRIPTIONS = [
  { name: 'Netflix', amount: 15.99, billing_cycle: 'monthly', category: 'Entertainment', next_billing_date: format(addDays(new Date(), 5), 'yyyy-MM-dd'), is_active: true },
  { name: 'Spotify Premium', amount: 10.99, billing_cycle: 'monthly', category: 'Entertainment', next_billing_date: format(addDays(new Date(), 12), 'yyyy-MM-dd'), is_active: true },
  { name: 'Amazon Prime', amount: 14.99, billing_cycle: 'monthly', category: 'Miscellaneous', next_billing_date: format(addDays(new Date(), 8), 'yyyy-MM-dd'), is_active: true },
  { name: 'Disney+', amount: 13.99, billing_cycle: 'monthly', category: 'Entertainment', next_billing_date: format(addDays(new Date(), 18), 'yyyy-MM-dd'), is_active: true },
  { name: 'Planet Fitness', amount: 24.99, billing_cycle: 'monthly', category: 'Personal Care', next_billing_date: format(addDays(new Date(), 1), 'yyyy-MM-dd'), is_active: true },
  { name: 'Apple iCloud', amount: 2.99, billing_cycle: 'monthly', category: 'Miscellaneous', next_billing_date: format(addDays(new Date(), 22), 'yyyy-MM-dd'), is_active: true },
  { name: 'YouTube Premium', amount: 13.99, billing_cycle: 'monthly', category: 'Entertainment', next_billing_date: format(addDays(new Date(), 15), 'yyyy-MM-dd'), is_active: true },
  { name: 'Adobe Creative Cloud', amount: 54.99, billing_cycle: 'monthly', category: 'Miscellaneous', next_billing_date: format(addDays(new Date(), 25), 'yyyy-MM-dd'), is_active: false }, // Canceled example
];

// Demo accounts - realistic bank accounts for full feature testing
export const DEMO_ACCOUNTS = [
  { 
    id: 'acc-checking', 
    name: 'Main Checking', 
    type: 'checking', 
    balance: 2450, 
    is_active: true 
  },
  { 
    id: 'acc-savings', 
    name: 'Emergency Savings', 
    type: 'savings', 
    balance: 650,  // Matches moat_current
    is_active: true 
  },
  { 
    id: 'acc-credit', 
    name: 'Amex Card', 
    type: 'credit', 
    balance: -3500,  // Matches demo debt (negative for credit)
    is_active: true 
  },
  { 
    id: 'acc-401k', 
    name: '401k Retirement', 
    type: 'investment', 
    balance: 25000, 
    is_active: true 
  },
];

// Demo consistency streak data for StreakTrackerWidget
export const DEMO_CONSISTENCY_STREAK = {
  currentStreak: 5,
  longestStreak: 12,
  lastLogDate: format(new Date(), 'yyyy-MM-dd'),
};

// Demo achievements for Achievements page
export const DEMO_ACHIEVEMENTS = {
  unlockedIds: ['first-blood', 'quarter-mark'],
  timestamps: {
    'first-blood': format(subDays(new Date(), 35), "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"),
    'quarter-mark': format(subDays(new Date(), 20), "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"),
  },
  initialDebt: 72000, // Slightly higher to show ~25% progress
};

// Demo hero profile - shows progress through the journey
export const DEMO_HERO_PROFILE = {
  onboardingComplete: true,
  onboarding_completed: true, // Alternative key
  onboardingStep: 6 as const,
  hourlyWage: 28, // ~$58k/year - median US income
  hourly_wage: 28, // Alternative key
  moatTarget: 1000,
  moat_target: 1000, // Alternative key
  moatCurrent: 650, // 65% progress - showing momentum
  moat_current: 650, // Alternative key
  createdAt: format(subDays(new Date(), 45), "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"), // 45 days ago
  last_active_date: format(new Date(), 'yyyy-MM-dd'),
  trial_started: true,
  // Activity log with dates for streak calculation (5-day streak with a gap)
  activityLog: [
    { date: format(subDays(new Date(), 0), 'yyyy-MM-dd'), type: 'login' },
    { date: format(subDays(new Date(), 1), 'yyyy-MM-dd'), type: 'login' },
    { date: format(subDays(new Date(), 2), 'yyyy-MM-dd'), type: 'login' },
    { date: format(subDays(new Date(), 3), 'yyyy-MM-dd'), type: 'transaction' },
    { date: format(subDays(new Date(), 4), 'yyyy-MM-dd'), type: 'login' },
    // Gap on day 5 for realism
    { date: format(subDays(new Date(), 6), 'yyyy-MM-dd'), type: 'payment' },
    { date: format(subDays(new Date(), 7), 'yyyy-MM-dd'), type: 'login' },
    { date: format(subDays(new Date(), 10), 'yyyy-MM-dd'), type: 'login' },
    { date: format(subDays(new Date(), 12), 'yyyy-MM-dd'), type: 'login' },
  ],
  // Array format for alternative parsing
  activity_log: [
    format(subDays(new Date(), 0), 'yyyy-MM-dd'),
    format(subDays(new Date(), 1), 'yyyy-MM-dd'),
    format(subDays(new Date(), 2), 'yyyy-MM-dd'),
    format(subDays(new Date(), 3), 'yyyy-MM-dd'),
    format(subDays(new Date(), 4), 'yyyy-MM-dd'),
    format(subDays(new Date(), 6), 'yyyy-MM-dd'),
    format(subDays(new Date(), 7), 'yyyy-MM-dd'),
  ],
};

// Demo savings vault for Moat visualization with enhanced fields
export const DEMO_SAVINGS_VAULT = {
  balance: 650,
  target: 1000,
  moat_balance: 650,
  moat_target: 1000,
  last_deposit_date: format(subDays(new Date(), 1), 'yyyy-MM-dd'),
  deposits: [
    { amount: 200, date: format(subDays(new Date(), 30), 'yyyy-MM-dd'), note: 'Initial deposit' },
    { amount: 150, date: format(subDays(new Date(), 20), 'yyyy-MM-dd'), note: 'Bonus from work' },
    { amount: 100, date: format(subDays(new Date(), 14), 'yyyy-MM-dd'), note: 'Weekly transfer' },
    { amount: 100, date: format(subDays(new Date(), 7), 'yyyy-MM-dd'), note: 'Weekly transfer' },
    { amount: 100, date: format(subDays(new Date(), 1), 'yyyy-MM-dd'), note: 'Weekly transfer' },
  ],
  deposit_history: [
    { amount: 200, date: format(subDays(new Date(), 30), 'yyyy-MM-dd') },
    { amount: 150, date: format(subDays(new Date(), 20), 'yyyy-MM-dd') },
    { amount: 100, date: format(subDays(new Date(), 14), 'yyyy-MM-dd') },
    { amount: 100, date: format(subDays(new Date(), 7), 'yyyy-MM-dd') },
    { amount: 100, date: format(subDays(new Date(), 1), 'yyyy-MM-dd') },
  ],
  // Milestone achievements for UI badges
  achieved_milestones: [25, 50],
  // RegroupingBanner fields
  was_secure: false,
  last_secure_date: null,
  breach_acknowledged: false,
  repair_mode_active: false,
  breachAcknowledged: false,
  repairMode: false,
};

// Generate realistic transactions for the demo
/**
 * Shape the generator actually produces: the canonical Transaction fields in
 * snake_case, as the localStorage hooks expect them.
 *
 * `flow` borrows the union from Transaction on purpose. This array was
 * `any[]`, which is why `flow: 'inflow'` type-checked happily while every one
 * of the ~40 readers compared against 'in' / 'out' and matched nothing --
 * income rendered as a negative expense and spend totals read $0 for a month.
 * Typing it is the part that stops this recurring; renaming the literals only
 * fixes today.
 */
type DemoTransactionRow = {
  id: string;
  date: string;
  description: string;
  amount: number;
  category: string;
  flow: Transaction['flow'];
  expense_id: string | null;
  debt_id?: string | null | undefined;
  notes?: string | undefined;
};

function generateDemoTransactions(): DemoTransactionRow[] {
  const transactions: DemoTransactionRow[] = [];
  const now = new Date();
  
  // Generate 3 months of transactions
  for (let monthOffset = 0; monthOffset < 3; monthOffset++) {
    const monthStart = startOfMonth(subMonths(now, monthOffset));
    const monthStr = format(monthStart, 'yyyy-MM');
    
    // Income - 2 biweekly paychecks per month
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 0), 'yyyy-MM-dd'),
      description: 'Payroll Deposit - ABC Corp',
      amount: 2900,
      category: 'Income',
      flow: 'in',
      expense_id: null,
      notes: 'Biweekly paycheck',
    });
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 14), 'yyyy-MM-dd'),
      description: 'Payroll Deposit - ABC Corp',
      amount: 2900,
      category: 'Income',
      flow: 'in',
      expense_id: null,
      notes: 'Biweekly paycheck',
    });
    
    // Housing - Rent on the 1st
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 0), 'yyyy-MM-dd'),
      description: 'Landlord - Monthly Rent',
      amount: 1450,
      category: 'Housing',
      flow: 'out',
      expense_id: 'e1',
      notes: '',
    });
    
    // Utilities
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 5), 'yyyy-MM-dd'),
      description: 'City Electric Co.',
      amount: 104 + Math.floor(Math.random() * 12),
      category: 'Utilities',
      flow: 'out',
      expense_id: 'e6',
      notes: '',
    });
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 8), 'yyyy-MM-dd'),
      description: 'Natural Gas Utility',
      amount: 46 + Math.floor(Math.random() * 8),
      category: 'Utilities',
      flow: 'out',
      expense_id: 'e7',
      notes: '',
    });
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 10), 'yyyy-MM-dd'),
      description: 'Water & Sewer Dept',
      amount: 40,
      category: 'Utilities',
      flow: 'out',
      expense_id: 'e8',
      notes: '',
    });
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 3), 'yyyy-MM-dd'),
      description: 'Xfinity Internet',
      amount: 60,
      category: 'Utilities',
      flow: 'out',
      expense_id: 'e10',
      notes: '',
    });
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 12), 'yyyy-MM-dd'),
      description: 'Verizon Wireless',
      amount: 85,
      category: 'Utilities',
      flow: 'out',
      expense_id: 'e11',
      notes: '',
    });
    
    // Transportation
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 15), 'yyyy-MM-dd'),
      description: 'Kia Finance - Auto Loan',
      amount: 499,
      category: 'Debt Payments',
      flow: 'out',
      expense_id: 'e12',
      debt_id: 'd3', // Links to Kia Auto Loan
      notes: '',
    });
    
    // Gas/Fuel - multiple times per month
    const gasStations = ['Shell', 'Exxon', 'Chevron', 'BP'];
    for (let i = 0; i < 4; i++) {
      transactions.push({
        id: uuidv4(),
        date: format(addDays(monthStart, 2 + i * 7), 'yyyy-MM-dd'),
        description: `${gasStations[i]} Gas Station`,
        amount: 34 + Math.floor(Math.random() * 10),
        category: 'Transportation',
        flow: 'out',
        expense_id: 'e13',
        notes: '',
      });
    }
    
    // Groceries - weekly shopping
    const groceryStores = ['Kroger', 'Walmart', 'Whole Foods', 'Trader Joe\'s'];
    for (let i = 0; i < 4; i++) {
      transactions.push({
        id: uuidv4(),
        date: format(addDays(monthStart, 3 + i * 7), 'yyyy-MM-dd'),
        description: groceryStores[i]!,
        amount: 135 + Math.floor(Math.random() * 25),
        category: 'Food',
        flow: 'out',
        expense_id: 'e17',
        notes: '',
      });
    }
    
    // Dining out (discretionary - for shadow cost calculations)
    const restaurants = ['Chipotle', 'Olive Garden', 'Local Pizza Shop', 'Starbucks', 'Panera Bread'];
    for (let i = 0; i < 5; i++) {
      transactions.push({
        id: uuidv4(),
        date: format(addDays(monthStart, 4 + i * 5), 'yyyy-MM-dd'),
        description: restaurants[i]!,
        amount: 14 + Math.floor(Math.random() * 16),
        category: 'Food',
        flow: 'out',
        expense_id: 'e18',
        notes: '',
      });
    }
    
    // Insurance
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 1), 'yyyy-MM-dd'),
      description: 'Blue Cross Health Insurance',
      amount: 180,
      category: 'Insurance & Healthcare',
      flow: 'out',
      expense_id: 'e20',
      notes: 'Monthly premium',
    });
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 18), 'yyyy-MM-dd'),
      description: 'State Farm Auto Insurance',
      amount: 120,
      category: 'Transportation',
      flow: 'out',
      expense_id: 'e14',
      notes: '',
    });
    
    // Subscriptions
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 5), 'yyyy-MM-dd'),
      description: 'Netflix',
      amount: 15.99,
      category: 'Entertainment',
      flow: 'out',
      expense_id: 'e28',
      notes: '',
    });
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 12), 'yyyy-MM-dd'),
      description: 'Spotify Premium',
      amount: 10.99,
      category: 'Entertainment',
      flow: 'out',
      expense_id: 'e28',
      notes: '',
    });
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 8), 'yyyy-MM-dd'),
      description: 'Amazon Prime',
      amount: 14.99,
      category: 'Miscellaneous',
      flow: 'out',
      expense_id: 'e38',
      notes: '',
    });
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 9), 'yyyy-MM-dd'),
      description: 'Disney+',
      amount: 13.99,
      category: 'Entertainment',
      flow: 'out',
      expense_id: 'e28',
      notes: '',
    });
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 1), 'yyyy-MM-dd'),
      description: 'Planet Fitness',
      amount: 24.99,
      category: 'Personal Care',
      flow: 'out',
      expense_id: 'e27',
      notes: '',
    });
    
    // Debt payments - linked to specific debts for balance tracking
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 20), 'yyyy-MM-dd'),
      description: 'Best Egg Loan Payment',
      amount: 808,
      category: 'Debt Payments',
      flow: 'out',
      expense_id: 'e34',
      debt_id: 'd1', // Links to Best Egg Loan
      notes: 'Auto-pay - Balance auto-updated',
    });
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 25), 'yyyy-MM-dd'),
      description: 'Amex Payment',
      amount: 90,
      category: 'Debt Payments',
      flow: 'out',
      expense_id: 'e35',
      debt_id: 'c1', // Links to Amex Card
      notes: 'Minimum payment',
    });
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 22), 'yyyy-MM-dd'),
      description: '401k Loan Repayment',
      amount: 469,
      category: 'Debt Payments',
      flow: 'out',
      expense_id: 'e37',
      debt_id: 'd2', // Links to 401k Loan
      notes: 'Payroll deduction',
    });
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 24), 'yyyy-MM-dd'),
      description: 'Chase Freedom Payment',
      amount: 75,
      category: 'Debt Payments',
      flow: 'out',
      expense_id: 'e36',
      debt_id: 'c2', // Links to Chase Freedom
      notes: 'Minimum payment',
    });
    
    // Savings transfer
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 1), 'yyyy-MM-dd'),
      description: 'Transfer to Emergency Fund',
      amount: 100,
      category: 'Savings & Investments',
      flow: 'out',
      expense_id: 'e31',
      notes: 'Building the Moat!',
    });
    
    // Entertainment/Hobbies (discretionary)
    transactions.push({
      id: uuidv4(),
      date: format(addDays(monthStart, 16), 'yyyy-MM-dd'),
      description: 'AMC Theaters',
      amount: 15,
      category: 'Entertainment',
      flow: 'out',
      expense_id: 'e30',
      notes: '',
    });
    
    // Additional discretionary spending for shadow cost demo
    if (monthOffset === 0) {
      transactions.push({
        id: uuidv4(),
        date: format(subDays(new Date(), 2), 'yyyy-MM-dd'),
        description: 'Amazon Purchase - Electronics',
        amount: 89.99,
        category: 'Miscellaneous',
        flow: 'out',
        expense_id: null,
        notes: 'New headphones',
      });
      transactions.push({
        id: uuidv4(),
        date: format(subDays(new Date(), 4), 'yyyy-MM-dd'),
        description: 'Target',
        amount: 67.50,
        category: 'Miscellaneous',
        flow: 'out',
        expense_id: null,
        notes: 'Home goods',
      });
      
      // Extra debt payment: this month's leftover goes to the snowball target
      transactions.push({
        id: uuidv4(),
        date: format(subDays(new Date(), 5), 'yyyy-MM-dd'),
        description: 'Extra Payment - Chase Freedom',
        amount: 350,
        category: 'Debt Payments',
        flow: 'out',
        expense_id: 'e36',
        debt_id: 'c2', // Links to Chase Freedom
        notes: 'Extra payment from this month\'s leftover',
      });
    }
  }
  
  // Sort by date descending (most recent first)
  return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

// Convert demo expenses to the format used by localStorage hooks
function convertDemoExpenses() {
  return DEMO_EXPENSES.map((expense, index) => ({
    id: expense.id,
    name: expense.name,
    amount: expense.planned,
    category: expense.category,
    is_income: false,
    user_id: DEMO_USER_ID,
    household_id: undefined,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    sort_order: index,
  }));
}

// Convert demo debts to the format used by localStorage hooks
function convertDemoDebts() {
  return DEMO_DEBTS.map(debt => ({
    id: debt.id,
    name: debt.name,
    balance: debt.balance,
    interest_rate: debt.apr,
    minimum_payment: debt.min,
    type: debt.type,
    user_id: DEMO_USER_ID,
    household_id: undefined,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }));
}

// Convert demo subscriptions to the format used by localStorage hooks
function convertDemoSubscriptions() {
  return DEMO_SUBSCRIPTIONS.map((sub, index) => ({
    id: uuidv4(),
    name: sub.name,
    amount: sub.amount,
    billing_cycle: sub.billing_cycle,
    category: sub.category,
    next_billing_date: sub.next_billing_date,
    is_active: sub.is_active,
    user_id: DEMO_USER_ID,
    household_id: undefined,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }));
}

// Convert transactions to the format used by localStorage hooks
function convertDemoTransactions() {
  const transactions = generateDemoTransactions();
  return transactions.map(tx => ({
    ...tx,
    user_id: DEMO_USER_ID,
    household_id: undefined,
    account_id: 'acc-checking', // Link to demo checking account
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }));
}

// Convert demo accounts to the format used by localStorage hooks
function convertDemoAccounts() {
  return DEMO_ACCOUNTS.map(account => ({
    ...account,
    user_id: DEMO_USER_ID,
    household_id: undefined,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }));
}

/**
 * Load all demo data into localStorage under the demo user ID.
 * This is completely isolated from real authenticated users.
 * 
 * SAFETY: Only loads demo data if no authenticated session exists.
 * Returns early with a warning if an auth session is detected.
 */
export function loadDemoData(): { loaded: boolean; summary: string } {
  try {
    // SAFETY CHECK: Detect if an auth session exists
    // Demo data should never be loaded for authenticated users
    const hasAuthSession = safeLocalStorage.keys().some(key => 
      key.includes('sb-') && key.includes('auth-token')
    );
    
    if (hasAuthSession) {
      console.warn('[Demo Data] Auth session detected. Refusing to load demo data for authenticated user.');
      return { loaded: false, summary: 'Cannot load demo data while logged in. Please log out first.' };
    }
    
    // Clear any existing demo data first
    clearDemoData();
    
    // Write demo data with the demo user prefix
    const prefix = `${DEMO_USER_ID}_`;
    
    // Expenses
    const expenses = convertDemoExpenses();
    safeLocalStorage.setItem(`${prefix}expenses`, JSON.stringify(expenses));
    
    // Debts
    const debts = convertDemoDebts();
    safeLocalStorage.setItem(`${prefix}debts`, JSON.stringify(debts));
    
    // Transactions
    const transactions = convertDemoTransactions();
    safeLocalStorage.setItem(`${prefix}transactions`, JSON.stringify(transactions));
    
    // Subscriptions
    const subscriptions = convertDemoSubscriptions();
    safeLocalStorage.setItem(`${prefix}subscriptions`, JSON.stringify(subscriptions));
    
    // Accounts (NEW)
    const accounts = convertDemoAccounts();
    safeLocalStorage.setItem(`${prefix}accounts`, JSON.stringify(accounts));
    safeLocalStorage.setItem(`${prefix}bdt_accounts`, JSON.stringify(accounts)); // Alternative key
    
    // Hero Profile
    safeLocalStorage.setItem(`${prefix}hero_profile`, JSON.stringify(DEMO_HERO_PROFILE));
    
    // Savings Vault (Moat)
    safeLocalStorage.setItem(`${prefix}savings_vault`, JSON.stringify(DEMO_SAVINGS_VAULT));
    
    // Monthly Income
    safeLocalStorage.setItem(`${prefix}bdt_income`, JSON.stringify(5800));
    
    // Strategy (key must match what DebtSnowball.tsx uses)
    safeLocalStorage.setItem(`${prefix}bdt_strategy`, JSON.stringify('Snowball'));
    // The sample plan starts with no extra payment added from the simulator.
    safeLocalStorage.removeItem(`${prefix}bdt_plan_extra`);
    
    // Consistency Streak (NEW) - for StreakTrackerWidget
    safeLocalStorage.setItem(`${prefix}bdt_consistency_streak`, JSON.stringify(DEMO_CONSISTENCY_STREAK));
    
    // Achievements (NEW) - for Achievements page
    safeLocalStorage.setItem(`${prefix}unlocked-achievements`, JSON.stringify(DEMO_ACHIEVEMENTS.unlockedIds));
    safeLocalStorage.setItem(`${prefix}achievement-timestamps`, JSON.stringify(DEMO_ACHIEVEMENTS.timestamps));
    safeLocalStorage.setItem(`${prefix}initial-debt-total`, JSON.stringify(DEMO_ACHIEVEMENTS.initialDebt));
    
    // Behavioral engine state (enhanced)
    safeLocalStorage.setItem(`${prefix}behavioral_engine`, JSON.stringify({
      lastCheckIn: new Date().toISOString(),
      streakDays: 5,
      totalStrikesCompleted: 3,
      lifetimeSaved: 450,
    }));
    
    // Getting started checklist progress (NEW)
    safeLocalStorage.setItem(`${prefix}getting_started_completed`, JSON.stringify([
      'add_income',
      'add_expenses', 
      'add_debts',
      'set_moat_goal',
      'review_strategy',
      // 'add_investment' - left incomplete for demo
    ]));
    
    const summary = `Loaded ${expenses.length} expenses, ${debts.length} debts, ${transactions.length} transactions, ${subscriptions.length} subscriptions, ${accounts.length} accounts, ${DEMO_ACHIEVEMENTS.unlockedIds.length} achievements`;
    
    console.log('[Demo Data]', summary);
    
    return { loaded: true, summary };
  } catch (error) {
    console.error('[Demo Data] Failed to load demo data:', error);
    return { loaded: false, summary: 'Failed to load demo data' };
  }
}

/**
 * Clear all demo data from localStorage
 */
export function clearDemoData(): void {
  const prefix = `${DEMO_USER_ID}_`;
  const keysToRemove: string[] = [];
  
  for (const key of safeLocalStorage.keys()) {
    if (key.startsWith(prefix)) {
      keysToRemove.push(key);
    }
  }
  
  keysToRemove.forEach(key => safeLocalStorage.removeItem(key));
}

/**
 * Check if demo data is currently loaded
 */
export function isDemoDataLoaded(): boolean {
  return safeLocalStorage.getItem(`${DEMO_USER_ID}_expenses`) !== null;
}
