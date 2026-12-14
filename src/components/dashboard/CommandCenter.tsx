/**
 * Command Center - 3-Column Dashboard Layout
 * 
 * Consolidates the three pillars of personal finance into one responsive grid:
 * 1. Your Debts - Active debt list with target indicator
 * 2. Monthly Budget - Income/expense summary with available for debt
 * 3. Payoff Strategy - Freedom date calculator with real-time updates
 */

import { totalPlannedExpenses } from "@/lib/budgetMath";
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  CreditCard, 
  Wallet, 
  Plus, 
  ArrowRight,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EditableValue } from '@/components/ui/editable-value';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { CompactDebtRow } from './CompactDebtRow';
import { PayoffStrategyCard } from './PayoffStrategyCard';
import { formatCurrency } from '@/lib/utils';
import { FUNCTIONAL_COPY, CARD_SUBTEXTS } from '@/lib/functionalVocabulary';
import type { Debt } from '@/hooks/useLocalDebts';
import type { DebtItem } from '@/lib/debtCalculations';

interface ExpenseWithId {
  id?: string;
  category: string;
  planned?: number;
  name?: string;
}

interface CommandCenterProps {
  debts: Debt[];
  debtItems: DebtItem[];
  income: number;
  expenses: ExpenseWithId[];
  leftover: number;
  /** Monthly amount the payoff plan uses: leftover plus any extra saved to the plan. Defaults to leftover. */
  payoffExtra?: number;
  strategy: 'Snowball' | 'Avalanche';
  currentBoss: Debt | null;
  freedomDate: string;
  onAddDebt?: () => void;
  // Budget editing props
  onIncomeChange?: (newIncome: number) => void;
  /** Income comes from Budget page Income lines; link there instead of editing inline. */
  incomeFromBudget?: boolean;
  onExpenseChange?: (id: string, newAmount: number) => void;
}

export function CommandCenter({
  debts,
  debtItems,
  income,
  expenses,
  leftover,
  payoffExtra,
  strategy,
  currentBoss,
  freedomDate,
  onAddDebt,
  onIncomeChange,
  incomeFromBudget = false,
  onExpenseChange,
}: CommandCenterProps) {
  // Calculate totals
  const totalExpenses = totalPlannedExpenses(expenses);
  const activeDebts = debts.filter(d => d.balance > 0);
  const totalDebt = activeDebts.reduce((sum, d) => sum + d.balance, 0);
  
  // Get top 5 expense categories by planned amount
  const topExpenses = [...expenses]
    .sort((a, b) => (b.planned || 0) - (a.planned || 0))
    .slice(0, 5);


  // Animation variants
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.1, duration: 0.4 }
    })
  };

  return (
    <TooltipProvider>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        {/* Column 1: Your Debts */}
        <motion.div
          custom={0}
          initial="hidden"
          animate="visible"
          variants={cardVariants}
        >
          <Card className="shadow-royal hover-lift h-full bg-white dark:bg-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-primary" />
                    {FUNCTIONAL_COPY.debts}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <AlertCircle className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-[250px]">
                        <p className="font-medium">What counts as debt?</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Loans and credit balances you are actively paying off to zero
                          (credit cards, student loans, mortgages, car loans).
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {CARD_SUBTEXTS.debts}
                  </p>
                </div>
                {activeDebts.length > 0 && (
                  <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/30">
                    {formatCurrency(totalDebt)}
                  </Badge>
                )}
              </div>
            </CardHeader>
            
            <CardContent className="space-y-2">
              {activeDebts.length === 0 ? (
                <div className="text-center py-6 space-y-3">
                  <div className="mx-auto w-12 h-12 rounded-full bg-success/10 flex items-center justify-center">
                    <TrendingUp className="h-6 w-6 text-success" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">No active debts!</p>
                    <p className="text-sm text-muted-foreground">
                      You're debt-free. Focus on building your emergency fund.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Debt list - max 5 shown */}
                  <div className="space-y-1">
                    {activeDebts.slice(0, 5).map(debt => (
                      <CompactDebtRow 
                        key={debt.id} 
                        debt={debt} 
                        isTarget={currentBoss?.id === debt.id}
                      />
                    ))}
                  </div>
                  
                  {activeDebts.length > 5 && (
                    <p className="text-xs text-muted-foreground text-center pt-1">
                      +{activeDebts.length - 5} more debts
                    </p>
                  )}
                </>
              )}
              
              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row gap-2 pt-3">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1 min-h-[44px]"
                  onClick={onAddDebt}
                >
                  <Plus className="h-4 w-4 mr-1" /> Add Debt
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="flex-1 min-h-[44px]"
                  asChild
                >
                  <Link to="/debts">
                    View Strategy <ArrowRight className="h-4 w-4 ml-1" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Column 2: Monthly Budget */}
        <motion.div
          custom={1}
          initial="hidden"
          animate="visible"
          variants={cardVariants}
        >
          <Card className="shadow-royal hover-lift h-full bg-white dark:bg-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Wallet className="h-5 w-5 text-success" />
                    {FUNCTIONAL_COPY.budget}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <AlertCircle className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-[250px]">
                        <p className="font-medium">What counts as an expense?</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Recurring monthly costs like rent, utilities, groceries, 
                          subscriptions, and discretionary spending.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {CARD_SUBTEXTS.budget}
                  </p>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-3">
              {/* Income Display/Edit */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-success/5 border border-success/20">
                <span className="font-medium">Monthly Income</span>
                {incomeFromBudget ? (
                  <Link
                    to="/budgets?group=Income"
                    className="text-lg font-bold text-success rounded-md px-1 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`Monthly income ${formatCurrency(income)}, edit Income lines on the Budget page`}
                  >
                    {formatCurrency(income)}
                  </Link>
                ) : onIncomeChange ? (
                  <EditableValue
                    value={income}
                    onChange={onIncomeChange}
                    prefix="$"
                    formatDisplay={formatCurrency}
                    className="text-lg font-bold text-success"
                    aria-label="Monthly income"
                  />
                ) : (
                  <span className="text-lg font-bold text-success">
                    {income > 0 ? formatCurrency(income) : '—'}
                  </span>
                )}
              </div>
              
              {/* Top Expenses */}
              {topExpenses.length > 0 ? (
                <div className="space-y-2">
                  {topExpenses.map((expense, i) => (
                    <div key={expense.id || i} className="flex items-center justify-between py-1.5 text-sm">
                      <span className="text-muted-foreground truncate max-w-[120px]">
                        {expense.name || expense.category}
                      </span>
                      {onExpenseChange && expense.id ? (
                        <EditableValue
                          value={expense.planned || 0}
                          onChange={(value) => onExpenseChange(expense.id!, value)}
                          prefix="$"
                          formatDisplay={formatCurrency}
                          className="font-medium"
                          aria-label={`${expense.name || expense.category} amount`}
                        />
                      ) : (
                        <span className="font-medium">
                          {formatCurrency(expense.planned || 0)}
                        </span>
                      )}
                    </div>
                  ))}
                  {expenses.length > 5 && (
                    <p className="text-xs text-muted-foreground">
                      +{expenses.length - 5} more categories
                    </p>
                  )}
                </div>
              ) : (
              <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground">
                    No budget items set up yet
                  </p>
                </div>
              )}
              
              {/* Available for Debt */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary/20">
                <span className="font-medium">Available for Debt</span>
                <span className="text-lg font-bold text-primary">
                  {formatCurrency(Math.max(0, leftover))}
                </span>
              </div>
              
              <Button 
                variant="outline" 
                className="w-full min-h-[44px]"
                asChild
              >
                <Link to="/budgets">
                  Open Budget Planner <ArrowRight className="h-4 w-4 ml-1" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        {/* Column 3: Payoff Strategy */}
        <PayoffStrategyCard
          debts={debts}
          debtItems={debtItems}
          leftover={payoffExtra ?? leftover}
          strategy={strategy}
          freedomDate={freedomDate}
          animationDelay={0.2}
        />
      </div>
    </TooltipProvider>
  );
}
