/**
 * Dynamic Dashboard with Progressive Disclosure
 * 
 * Uses useDashboardState hook for conditional rendering based on user data milestones.
 * Layout: 3-zone system with Moat (Defense), Boss (Offense), and Intel Feed.
 */

import { totalPlannedExpenses, plannedLeftover } from "@/lib/budgetMath";
import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { DollarSign, TrendingUp, Target, AlertTriangle, BarChart3, TrendingDown, CreditCard, Trophy, Heart, Sparkles } from "lucide-react";
import { Link, useNavigate } from "@/lib/router-compat";
import { FinancialCard } from "@/components/FinancialCard";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { FinancialCardSkeleton } from "@/components/FinancialCardSkeleton";
import { ChartCardSkeleton } from "@/components/ChartCardSkeleton";
import { ChartInsight } from "@/components/ChartInsight";
import { OptimizeStrategyDialog } from "@/components/OptimizeStrategyDialog";
import { EmptyChartNotice } from "@/components/EmptyChartNotice";
import { AchievementCard } from "@/components/AchievementCard";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { DashboardEmptyState } from "@/components/DashboardEmptyState";
import { MoatBuilder } from "@/components/defense/MoatBuilder";
import { RegroupingBanner } from "@/components/defense/RegroupingBanner";
// HeroTipsFeed removed - consolidated into simpler dashboard
import { DebtItem } from '@/lib/debtCalculations';
import { calculateMoatHealth } from '@/lib/moatCalculations';
import { useHeroProfile } from '@/hooks/useHeroProfile';
import { useMoatStatus } from '@/hooks/useMoatStatus';
import { useDashboardState } from '@/hooks/useDashboardState';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIncome, useStrategy, useExpenses, useAssets, useDebtExtra } from "@/hooks/useLocalSettings";
import { useLocalDebts } from "@/hooks/useLocalDebts";
import { useLocalSubscriptions } from "@/hooks/useLocalSubscriptions";
import { useLocalTransactions } from "@/hooks/useLocalTransactions";
import { useLocalAccounts } from "@/hooks/useLocalAccounts";
import { useAutoPlaidSync } from "@/hooks/useAutoPlaidSync";
import { useProfile } from "@/hooks/useProfile";
import { useAchievements } from "@/hooks/useAchievements";
import { useSubscriptionStatus } from "@/hooks/useSubscriptionStatus";
import { formatCurrency } from "@/lib/constants";
import { generateFinancialInsights, type InsightData } from "@/lib/insights";
import { simulatePayoff } from "@/lib/debtCalculations";
import { useAuth } from "@/hooks/useAuth";
import { useMilestoneCelebrations } from "@/hooks/useMilestoneCelebrations";
import { reclaimedWorkHours } from "@/lib/workHours";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { CustomPieLegend, CustomLineLegend } from "@/components/charts/CustomChartLegend";
import { CHART_COLORS, STANDARD_TOOLTIP_STYLE, currencyFormatter } from "@/lib/chartConfig";

// New dashboard components
import { InitializeMissionCard } from "@/components/dashboard/InitializeMissionCard";
import { BossCard } from "@/components/dashboard/BossCard";
import { IntelFeed } from "@/components/dashboard/IntelFeed";
import { StatusBanner } from "@/components/dashboard/StatusBanner";
import { CommandCenter } from "@/components/dashboard/CommandCenter";
import { QuickAddDebtDialog } from "@/components/dashboard/QuickAddDebtDialog";
import { TrialCountdownBanner } from "@/components/dashboard/TrialCountdownBanner";
import { GettingStartedChecklist } from "@/components/dashboard/GettingStartedChecklist";
import { EmergencyFundCard } from "@/components/dashboard/EmergencyFundCard";
import { BehavioralHintCard } from "@/components/dashboard/BehavioralHintCard";
import { DraftBudgetSheet } from "@/components/dashboard/DraftBudgetSheet";
import { SwipeablePageWrapper } from '@/components/SwipeablePageWrapper';
import { useLocalExpenses } from "@/hooks/useLocalExpenses";
import { useBehavioralEngine } from "@/hooks/useBehavioralEngine";
import { generateBudgetDraft, type BudgetDraft, type BudgetAllocation } from "@/lib/budgetDraftEngine";
import { format, addMonths } from "date-fns";
import { getSurvivalCategories } from "@/lib/debtInsights";
import { strategyTargetDebt } from "@/lib/strategyTarget";
import { simulatePayoff as simulatePayoffCalc } from "@/lib/debtCalculations";

export const Dashboard = () => {
  const navigate = useNavigate();
  const [income, setIncome, , incomeFromBudget] = useIncome();
  const [expenses, , isLoadingExpenses] = useExpenses();
  
  // Use the new dashboard state hook for progressive disclosure
  const dashboardState = useDashboardState();
  
  // Critical data loads first
  const { debts, isLoading: isLoadingDebts } = useLocalDebts('critical');
  const { subscriptions, getTotalMonthlySpend, isLoading: isLoadingSubscriptions } = useLocalSubscriptions('critical');
  
  // For inline expense editing
  const { expenses: localExpenses, updateExpense, addExpense } = useLocalExpenses('critical');
  
  // Accounts for checklist
  const { accounts, reload: reloadAccounts } = useLocalAccounts();
  
  const [strategy, setStrategy] = useStrategy();
  const [assets] = useAssets();
  const [optimizeDialogOpen, setOptimizeDialogOpen] = useState(false);
  const [quickAddDebtOpen, setQuickAddDebtOpen] = useState(false);
  const [draftBudgetOpen, setDraftBudgetOpen] = useState(false);
  const [draftResult, setDraftResult] = useState<BudgetDraft | null>(null);
  const [isDrafting, setIsDrafting] = useState(false);
  const { toast } = useToast();
  const emergencyFundCardRef = useRef<HTMLDivElement>(null);

  // Secondary data (transactions for charts) loads after
  const { transactions, isLoading: isLoadingTransactions, reload: reloadTransactions } = useLocalTransactions('secondary');
  useAutoPlaidSync(() => {
    reloadTransactions();
    reloadAccounts();
  });
  const { profile: userProfile } = useProfile();
  
  // Hero Profile for moat calculations
  const { profile: heroProfile, setMoatCurrent, setMoatTarget } = useHeroProfile();
  
  // Moat status for regrouping detection
  const { isRegrouping, isVulnerable, bannerDismissed } = useMoatStatus();

  // Subscription status for trial countdown
  const { isTrialing, trialEnd, interval } = useSubscriptionStatus();


  // Critical data loading state (for main cards)
  const isCriticalLoading = isLoadingExpenses || isLoadingDebts || isLoadingSubscriptions;
  
  // Secondary data loading state (for charts)
  const isSecondaryLoading = isLoadingTransactions;
  
  // Calculate Moat health for Primary Quest logic
  const moatHealth = useMemo(() => 
    calculateMoatHealth(heroProfile.moat_current, heroProfile.moat_target),
    [heroProfile.moat_current, heroProfile.moat_target]
  );
  
  // Determine if dashboard should show regrouping theme
  const showRegroupingTheme = isRegrouping || isVulnerable;

  const hasAnyTransactions = useMemo(() => transactions.length > 0, [transactions]);

  const totalExpenses = useMemo(() => totalPlannedExpenses(expenses), [expenses]);
  
  // One shared number for money going to debt beyond minimums: budget
  // leftover, extra debt payment lines and the extra saved to the plan.
  const leftover = useDebtExtra().total;
  
  // Handler for inline expense editing in Command Center
  const handleExpenseChange = useCallback((id: string, newAmount: number) => {
    updateExpense(id, { amount: newAmount });
  }, [updateExpense]);

  // Draft Budget handler
  const handleDraftBudget = useCallback(async () => {
    setIsDrafting(true);
    setDraftResult(null);
    setDraftBudgetOpen(true);
    try {
      const result = await generateBudgetDraft({
        income: income || 0,
        expenses: localExpenses,
        debts: debts.map(d => ({ name: d.name, balance: d.balance, interest_rate: d.interest_rate, minimum_payment: d.minimum_payment })),
        transactions,
        subscriptions,
        strategy: strategy === 'Avalanche' ? 'Avalanche' : 'Snowball',
      }, !!user);
      setDraftResult(result);
    } catch (e) {
      toast({ title: "Budget draft failed", description: e instanceof Error ? e.message : "Please try again", variant: "destructive" });
      setDraftBudgetOpen(false);
    } finally {
      setIsDrafting(false);
    }
  }, [income, localExpenses, debts, transactions, subscriptions, strategy, toast]);

  // Apply draft allocations
  const handleApplyDraft = useCallback((allocations: BudgetAllocation[]) => {
    allocations.forEach((a) => {
      if (a.expenseId && a.expenseId !== 'new') {
        updateExpense(a.expenseId, { amount: a.suggestedAmount });
      } else {
        addExpense({ name: a.name, amount: a.suggestedAmount, category: a.category, is_income: false });
      }
    });
    setDraftBudgetOpen(false);
    toast({ title: "Budget applied!", description: "Your budget has been updated with the AI suggestions." });
  }, [updateExpense, addExpense, toast]);
  
  const schedule = useMemo(() => 
    simulatePayoff(debts.map(d => ({
      id: d.id,
      name: d.name,
      balance: d.balance,
      min: d.minimum_payment,
      apr: d.interest_rate,
      type: d.type as 'card' | 'loan'
    })), leftover, strategy as "Snowball" | "Avalanche"), [debts, leftover, strategy]
  );

  // Calculate freedom date from schedule
  const freedomDate = useMemo(() => {
    if (schedule.timeline.length === 0) return 'Debt Free!';
    const lastEntry = schedule.timeline[schedule.timeline.length - 1];
    return lastEntry?.label || 'Calculating...';
  }, [schedule]);

  const totalAssets = assets.reduce((sum, asset) => sum + (asset.value || 0), 0);
  const totalDebt = debts.reduce((sum, debt) => sum + (debt.balance || 0), 0);
  const netWorth = totalAssets - totalDebt;
  const monthlySubscriptionSpend = getTotalMonthlySpend();

  // Prepare debt items for Freedom timeline Widget
  const debtItems: DebtItem[] = useMemo(() => 
    debts.map(d => ({
      id: d.id,
      name: d.name,
      balance: d.balance,
      min: d.minimum_payment,
      apr: d.interest_rate,
      type: d.type as 'card' | 'loan'
    })), [debts]
  );

  // Calculate avalanche vs snowball savings for behavioral hints
  const avalancheSavings = useMemo(() => {
    const activeDebtItems = debtItems.filter(d => d.balance > 0);
    if (activeDebtItems.length === 0 || leftover <= 0) return 0;
    
    const snowballResult = simulatePayoffCalc(activeDebtItems, leftover, 'Snowball');
    const avalancheResult = simulatePayoffCalc(activeDebtItems, leftover, 'Avalanche');
    
    return Math.max(0, snowballResult.totalInterest - avalancheResult.totalInterest);
  }, [debtItems, leftover]);

  // Get highest APR for behavioral hints
  const highestApr = useMemo(() => {
    if (debts.length === 0) return 0;
    return Math.max(...debts.map(d => d.interest_rate));
  }, [debts]);

  // Check if survival budget is exceeded
  const survivalOverBudget = useMemo(() => {
    const survivalCategories = getSurvivalCategories();
    const survivalExpenses = expenses.filter(e => survivalCategories.includes(e.category));
    const survivalPlanned = survivalExpenses.reduce((sum, e) => sum + (e.planned || 0), 0);
    const survivalActual = survivalExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    return survivalActual > survivalPlanned;
  }, [expenses]);

  // Behavioral hint data
  const behavioralHintData = useMemo(() => ({
    moatProgress: heroProfile.moat_target > 0 
      ? (heroProfile.moat_current / heroProfile.moat_target) * 100 
      : 0,
    moatTarget: heroProfile.moat_target || 1000,
    moatCurrent: heroProfile.moat_current || 0,
    leftover,
    totalDebt,
    highestApr,
    strategy: dashboardState.strategy,
    avalancheSavings,
    survivalOverBudget,
    debtCount: debts.filter(d => d.balance > 0).length,
    hasHighInterestDebt: highestApr > 20,
  }), [heroProfile, leftover, totalDebt, highestApr, dashboardState.strategy, avalancheSavings, survivalOverBudget, debts]);

  // Calculate achievement stats
  const debtsPaidOff = useMemo(() => 
    debts.filter(d => d.balance === 0).length, [debts]
  );
  
  const { achievements, unlockedCount, totalCount } = useAchievements({
    totalDebt,
    debtsPaidOff,
    totalDebts: debts.length,
  }, !isLoadingDebts);

  // Get greeting name
  const greetingName = userProfile?.first_name || userProfile?.display_name || 'hero';

  // Auth
  const { user } = useAuth();

  const paidDebtIds = useMemo(() => debts.filter(d => d.balance === 0).map(d => d.id), [debts]);

  // Emergency fund milestone: confetti once per account, never on a plain visit.
  useMilestoneCelebrations({
    ready: !isLoadingDebts && !isLoadingExpenses,
    emergencyFund: heroProfile.moat_current || 0,
    plannedBudget: totalExpenses,
    paidDebtIds,
  });

  // Debt-free date for the welcome card: the same schedule the Payoff Strategy
  // card uses, shown with the full month name.
  const hasActiveDebts = debts.some(d => d.balance > 0);
  const payoffMonthsAway = schedule.clearsDebt && schedule.timeline.length > 0 ? schedule.timeline.length : undefined;
  const debtFreeLabel = useMemo(() => {
    if (!payoffMonthsAway) return null;
    const now = new Date();
    return format(new Date(now.getFullYear(), now.getMonth() + payoffMonthsAway - 1, 1), 'MMMM yyyy');
  }, [payoffMonthsAway]);
  const monthsAwayText = payoffMonthsAway
    ? `${payoffMonthsAway} month${payoffMonthsAway === 1 ? '' : 's'} away`
    : '';
  const workHours = reclaimedWorkHours(schedule.totalInterest, heroProfile.hourly_wage, heroProfile.pay_type, heroProfile.annual_salary);
  const payoffSentence = workHours === null
    ? monthsAwayText
    : `${monthsAwayText}, about ${workHours.toLocaleString('en-US')} work hours you get back`;

  const handleAdjustGoal = useCallback(() => {
    const card = emergencyFundCardRef.current;
    if (!card) return;
    card.scrollIntoView({ block: 'center' });
    card.focus({ preventScroll: true });
  }, []);

  // Zoe's one-line reason for the next priority, from fixed templates only.
  const nextPriorityReason = useMemo(() => {
    const boss = dashboardState.currentBoss;
    if (boss) {
      if (!boss.name) return null;
      if (dashboardState.strategy === 'Avalanche') {
        if (!(boss.interest_rate > 0)) return null;
        return `${boss.name} charges the most interest at ${boss.interest_rate}%, so every extra dollar here saves the most.`;
      }
      if (!(boss.minimum_payment > 0)) return null;
      return `${boss.name} is your smallest balance, so clearing it first gives you a quick win and frees ${formatCurrency(boss.minimum_payment)} a month for the next one.`;
    }
    if ((heroProfile.moat_current || 0) < 1000) {
      return "A $1,000 cushion comes first, so a surprise bill doesn't land on a credit card.";
    }
    return null;
  }, [dashboardState.currentBoss, dashboardState.strategy, heroProfile.moat_current]);

  // Check if user is new (no meaningful data)
  const isNewUser = useMemo(() => {
    const hasNoIncome = !income || income === 0;
    const hasNoExpenses = totalExpenses === 0;
    const hasNoDebts = debts.length === 0;
    const hasNoTransactions = transactions.length === 0;
    
    return hasNoIncome && hasNoExpenses && hasNoDebts && hasNoTransactions;
  }, [income, totalExpenses, debts.length, transactions.length]);

  // Prepare spending by category data with insights
  const spendingByCategory = useMemo(() => {
    const categoryTotals: { [key: string]: number } = {};
    expenses.forEach(expense => {
      const category = expense.category || "Other";
      categoryTotals[category] = (categoryTotals[category] || 0) + (expense.amount || 0);
    });
    return Object.entries(categoryTotals).map(([name, value]) => ({ name, value }));
  }, [expenses]);

  // Find largest expense category for insights
  const largestExpenseCategory = useMemo(() => {
    if (spendingByCategory.length === 0) return undefined;
    
    const largest = spendingByCategory.reduce((max, category) => 
      category.value > max.value ? category : max
    );
    
    const percentage = totalExpenses > 0 ? (largest.value / totalExpenses) * 100 : 0;
    return { name: largest.name, amount: largest.value, percentage };
  }, [spendingByCategory, totalExpenses]);

  // Generate insights
  const insightData: InsightData = {
    income,
    expenses: totalExpenses,
    netWorth,
    subscriptions: monthlySubscriptionSpend,
    availableForDebt: leftover,
    totalDebt,
    totalTransactions: transactions.length,
    largestExpenseCategory,
    // Only a schedule that actually clears the debt has a payoff length. When it
    // doesn't, timeline.length is just the simulation's 600-month cap.
    payoffMonths: schedule.clearsDebt ? schedule.timeline.length : undefined,
    // No previous* fields: we do not store the history needed to compute a real
    // month-over-month change, and we no longer invent one. See lib/insights.ts.
  };

  const insights = generateFinancialInsights(insightData);

  // Chart insights
  const spendingInsight = useMemo(() => {
    if (largestExpenseCategory && largestExpenseCategory.percentage > 50) {
      return `${largestExpenseCategory.name} represents over half of your spending. Consider if this allocation aligns with your priorities.`;
    }
    if (spendingByCategory.length > 8) {
      return "You have many spending categories. Consider consolidating to better track your major expenses.";
    }
    if (spendingByCategory.length === 0) {
      return "Start by adding expense categories to better understand your spending patterns.";
    }
    return "Your spending appears well-distributed across categories.";
  }, [largestExpenseCategory, spendingByCategory]);

  const debtInsight = useMemo(() => {
    if (debts.length === 0) return "Great job staying debt-free! Keep building your wealth.";
    if (leftover === 0) return "Find ways to increase available funds for faster debt payoff.";
    
    // Same target and reason as "Next priority", so the two never disagree.
    const target = dashboardState.currentBoss;
    if (target?.name) {
      if (dashboardState.strategy === 'Avalanche') {
        return `Focus on paying off ${target.name} first. Your Avalanche plan pays the highest interest rate first, and it charges ${target.interest_rate}%.`;
      }
      const avalancheTarget = strategyTargetDebt(debts, 'Avalanche');
      const note = avalancheTarget?.name && avalancheTarget.id !== target.id && avalancheSavings > 0
        ? ` With Avalanche, you'd pay ${avalancheTarget.name} first and save more on interest.`
        : '';
      return `Focus on paying off ${target.name} first. Your Snowball plan pays the smallest balance first.${note}`;
    }

    return "You're making good progress on your debt payoff journey!";
  }, [debts, leftover, dashboardState.currentBoss, dashboardState.strategy, avalancheSavings]);

  // Prepare legend data for pie chart
  const pieLegendData = useMemo(() => 
    spendingByCategory.map((cat, index) => ({
      name: cat.name,
      value: cat.value,
      percentage: totalExpenses > 0 ? `${((cat.value / totalExpenses) * 100).toFixed(1)}%` : '0%',
      color: CHART_COLORS[index % CHART_COLORS.length]!
    })), [spendingByCategory, totalExpenses]
  );

  // Show empty state for new users
  if (!isCriticalLoading && !isSecondaryLoading && isNewUser) {
    return (
      <SwipeablePageWrapper leftRoute="/budgets">
        <div className="space-y-6 lg:space-y-8">
          <DashboardEmptyState
            greetingName={greetingName}
            showGuidedSetup={!!user && heroProfile?.onboarding_completed === false}
          />
        </div>
      </SwipeablePageWrapper>
    );
  }

  // Show Initialize Mission if user has completed onboarding but has no debts
  if (!dashboardState.isLoading && dashboardState.shouldShowInitializeMission) {
    return (
      <SwipeablePageWrapper leftRoute="/budgets">
        <InitializeMissionCard />
      </SwipeablePageWrapper>
    );
  }

  return (
    <SwipeablePageWrapper leftRoute="/budgets">
      <div className={cn("space-y-6 lg:space-y-8", showRegroupingTheme && "regrouping-theme")}>
      {/* ========================================= */}
      {/* HERO WELCOME SECTION - Command Center    */}
      {/* ========================================= */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="p-6 sm:p-8 rounded-xl bg-white dark:bg-card border border-border/60 shadow-xs"
      >
        <div className="flex flex-col gap-6">
          {/* Greeting */}
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Welcome, {greetingName}
            </h1>
            <p className="text-muted-foreground">
              Here's where your money stands this month.
            </p>
          </div>

          {/* Debt-free date */}
          {hasActiveDebts ? (
            debtFreeLabel ? (
              <div data-testid="hero-debt-free-date">
                <p className="sr-only">{`Debt-free by ${debtFreeLabel}, ${payoffSentence}.`}</p>
                <div aria-hidden="true">
                  <p className="text-sm font-semibold text-foreground">Debt-free by</p>
                  <p className="font-bold text-[40px] lg:text-[56px] leading-tight tracking-normal text-foreground">
                    {debtFreeLabel}
                  </p>
                  <p className="mt-1 text-base text-foreground">{payoffSentence}.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-foreground" data-testid="hero-no-payoff-date">
                <p className="font-bold">No debt-free date yet</p>
                <p>Your current payments don't pay these debts off. Add an extra payment to see your date.</p>
                <Link to="/debts" className="inline-flex min-h-[24px] items-center font-semibold text-primary underline underline-offset-2 hover:no-underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring rounded-sm">Change plan</Link>
              </div>
            )
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <p className="text-base font-semibold text-foreground">Add your debts to see your debt-free date</p>
              <Button variant="outline" className="min-h-[44px] rounded-xl font-semibold" onClick={() => setQuickAddDebtOpen(true)}>
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                Add Debt
              </Button>
            </div>
          )}

          {/* Next priority */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Next priority</p>
            <p className="text-lg font-semibold text-primary">
              {dashboardState.currentBoss 
                ? `Pay off ${dashboardState.currentBoss.name}` 
                : 'Build your emergency fund'}
            </p>
            {nextPriorityReason && (
              <div className="flex items-start gap-2 max-w-2xl" data-testid="zoe-priority-reason">
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary"
                >
                  Z
                </span>
                <p className="text-sm text-foreground">
                  <span className="font-bold">Zoe</span>{' '}
                  {nextPriorityReason}{' '}
                  {dashboardState.currentBoss ? (
                    <Link
                      to="/debts"
                      className="inline-flex min-h-[24px] items-center font-semibold text-primary underline underline-offset-2 hover:no-underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      Change plan
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAdjustGoal}
                      aria-controls="emergency-fund-card"
                      className="inline-flex min-h-[24px] items-center font-semibold text-primary underline underline-offset-2 hover:no-underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      Adjust your goal
                    </button>
                  )}
                </p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <Button 
              variant="outline" 
              size="lg" 
              className="min-w-[140px] font-semibold rounded-xl"
              onClick={handleDraftBudget}
              disabled={isDrafting}
            >
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              <span className="text-sm sm:text-base">{isDrafting ? 'Drafting...' : 'Draft My Budget'}</span>
            </Button>
            <Button 
              variant="default" 
              size="lg" 
              className="min-w-[140px] font-semibold rounded-xl"
              asChild
            >
              <Link to="/reports">
                <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                <span className="text-sm sm:text-base">View Reports</span>
              </Link>
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Getting Started Checklist - Progressive onboarding */}
      <GettingStartedChecklist
        income={income || 0}
        expenses={expenses}
        debts={debts}
        transactions={transactions}
        moatCurrent={heroProfile.moat_current || 0}
        accounts={accounts}
      />

      {/* Unified Status Banner - Single priority slot */}
      <StatusBanner
        isTrialing={isTrialing}
        trialEnd={trialEnd}
        interval={interval}
        isRegrouping={false}
        isVulnerable={false}
        bannerDismissed={bannerDismissed}
      />

      {/* ========================================= */}
      {/* 3-COLUMN COMMAND CENTER                  */}
      {/* ========================================= */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <CommandCenter
          debts={debts}
          debtItems={debtItems}
          income={income || 0}
          expenses={expenses}
          leftover={leftover}
          strategy={dashboardState.strategy}
          currentBoss={dashboardState.currentBoss}
          freedomDate={freedomDate}
          onAddDebt={() => setQuickAddDebtOpen(true)}
          onIncomeChange={setIncome}
          incomeFromBudget={incomeFromBudget}
          onExpenseChange={handleExpenseChange}
        />
      </motion.div>

      {/* ========================================= */}
      {/* EMERGENCY FUND & BEHAVIORAL HINTS        */}
      {/* ========================================= */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6"
      >
        {/* Emergency Fund Card */}
        <div
          id="emergency-fund-card"
          ref={emergencyFundCardRef}
          tabIndex={-1}
          data-testid="emergency-fund-card"
          className="h-full rounded-xl focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <EmergencyFundCard
            current={heroProfile.moat_current || 0}
            target={heroProfile.moat_target || 1000}
            onCurrentChange={setMoatCurrent}
            onTargetChange={setMoatTarget}
            animationDelay={0.1}
          />
        </div>
        
        {/* Behavioral Hints Card */}
        <BehavioralHintCard
          data={behavioralHintData}
          animationDelay={0.15}
        />
      </motion.div>

      {/* Financial insights - Left after essentials, Spending Impact, Freedom timeline */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <IntelFeed
          canShowShadowBudget={dashboardState.canShowShadowBudget}
          canShowFreedom={debtItems.length > 0}
          debts={debtItems}
          extraBudget={leftover}
          strategy={dashboardState.strategy}
        />
      </motion.div>

      <QuickAddDebtDialog
        open={quickAddDebtOpen}
        onOpenChange={setQuickAddDebtOpen}
      />

      {/* AI Budget Draft Sheet */}
      <DraftBudgetSheet
        open={draftBudgetOpen}
        onOpenChange={setDraftBudgetOpen}
        draft={draftResult}
        isLoading={isDrafting}
        currentExpenses={localExpenses.map(e => ({ id: e.id, name: e.name, amount: e.amount }))}
        onApply={handleApplyDraft}
      />

      {/* Financial Overview Section */}
      {dashboardState.canShowFinancialOverview && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="space-y-6"
        >
          <h2 className="pt-8 text-xs font-semibold text-muted-foreground tracking-widest uppercase">Financial overview</h2>
          <div 
            className={cn(
              "grid gap-6 items-stretch",
              dashboardState.visibleFinancialCardCount === 4 && "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
              dashboardState.visibleFinancialCardCount === 3 && "grid-cols-1 sm:grid-cols-3",
              dashboardState.visibleFinancialCardCount === 2 && "grid-cols-1 sm:grid-cols-2",
              dashboardState.visibleFinancialCardCount === 1 && "grid-cols-1 max-w-md"
            )} 
            data-tour="financial-overview"
          >
          {isCriticalLoading ? (
            <>
              <FinancialCardSkeleton />
              <FinancialCardSkeleton />
              <FinancialCardSkeleton />
              <FinancialCardSkeleton />
            </>
          ) : (
            <>
              {dashboardState.canShowIncomeCard && (
                <FinancialCard
                  title="Monthly income"
                  amount={income}
                  icon={DollarSign}
                  trend="up"
                  to="/reports/income"
                  previousAmount={insightData.previousIncome}
                  insight={insights.income}
                />
              )}
              {dashboardState.canShowExpenseCard && (
                <FinancialCard
                  title="Planned expenses"
                  amount={totalExpenses}
                  icon={TrendingUp}
                  trend="neutral"
                  to="/reports/expenses"
                  previousAmount={insightData.previousExpenses}
                  insight={insights.expenses}
                />
              )}
              {dashboardState.canShowAvailableCard && (
                <FinancialCard
                  title="Available for debt"
                  amount={leftover}
                  icon={Target}
                  trend="up"
                  to="/reports/available"
                  previousAmount={insightData.previousAvailableForDebt}
                  insight={insights.availableForDebt}
                />
              )}
              {dashboardState.canShowNetWorthCard && (
                <FinancialCard
                  title="Net worth"
                  amount={netWorth}
                  icon={AlertTriangle}
                  trend={netWorth >= 0 ? "up" : "down"}
                  to="/reports/net-worth"
                  previousAmount={insightData.previousNetWorth}
                  insight={insights.netWorth}
                />
              )}
            </>
          )}
          </div>
        </motion.div>
      )}

      {/* Insights & Analytics Section - Tabbed Interface */}
      {(dashboardState.canShowAnalytics || dashboardState.canShowAchievements) && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="space-y-6"
        >
          <h2 className="pt-8 text-xs font-semibold text-muted-foreground tracking-widest uppercase">
            Insights &amp; progress
          </h2>

          <Tabs defaultValue={dashboardState.canShowAnalytics ? "analytics" : "achievements"} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="analytics" className="gap-2" disabled={!dashboardState.canShowAnalytics}>
                <BarChart3 className="h-4 w-4" />
                Analytics
              </TabsTrigger>
              <TabsTrigger value="achievements" className="gap-2" disabled={!dashboardState.canShowAchievements}>
                <Trophy className="h-4 w-4" />
                Milestones
              </TabsTrigger>
            </TabsList>

            <TabsContent value="analytics" className="space-y-6">
              {isSecondaryLoading ? (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-6">
                  <ChartCardSkeleton />
                  <ChartCardSkeleton />
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-6 items-stretch">
                  {/* Spending by category Chart */}
                  {dashboardState.canShowSpendingChart && (
                    <Card className="overflow-hidden h-full shadow-royal hover-lift bg-white dark:bg-card">
                      <CardHeader className="p-6">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                          <BarChart3 className="h-5 w-5 text-primary" aria-hidden="true" />
                          Spending by category
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-6 pt-0">
                        {spendingByCategory.length > 0 ? (
                          <>
                            <div className="h-[300px]">
                              <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                  <Pie
                                    data={spendingByCategory}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    outerRadius="75%"
                                    innerRadius="30%"
                                    stroke="hsl(var(--background))"
                                    strokeWidth={2}
                                    label={false}
                                  >
                                    {spendingByCategory.map((_, index) => (
                                      <Cell 
                                        key={index} 
                                        fill={CHART_COLORS[index % CHART_COLORS.length]!}
                                      />
                                    ))}
                                  </Pie>
                                  <Tooltip 
                                    formatter={currencyFormatter}
                                    contentStyle={STANDARD_TOOLTIP_STYLE}
                                  />
                                </PieChart>
                              </ResponsiveContainer>
                            </div>
                            <CustomPieLegend data={pieLegendData} />
                            {spendingInsight && (
                              <div className="mt-4">
                                <ChartInsight insight={spendingInsight} type="info" />
                              </div>
                            )}
                          </>
                        ) : (
                          <EmptyChartNotice />
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Debt payoff projection - Full Width */}
                  {dashboardState.canShowDebtProjection && (
                    <Card className={cn(
                      "overflow-hidden h-full shadow-royal hover-lift bg-white dark:bg-card",
                      dashboardState.canShowSpendingChart && "xl:col-span-2"
                    )}>
                      <CardHeader className="p-6">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                          <TrendingDown className="h-5 w-5 text-primary" />
                          Debt payoff projection
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-6 pt-0">
                        {schedule.timeline.length > 0 ? (
                          <>
                            <CustomLineLegend items={[{ label: "Total Balance", color: "hsl(var(--primary))" }]} />
                            <div className="h-[280px]">
                              <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={schedule.timeline} margin={{ left: 10, right: 10, top: 10, bottom: 10 }}>
                                  <CartesianGrid 
                                    strokeDasharray="3 3" 
                                    stroke="hsl(var(--border))" 
                                    strokeOpacity={0.5}
                                  />
                                  <XAxis 
                                    dataKey="label" 
                                    stroke="hsl(var(--muted-foreground))"
                                    fontSize={12}
                                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                                  />
                                  <YAxis 
                                    tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                                    stroke="hsl(var(--muted-foreground))"
                                    fontSize={12}
                                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                                  />
                                  <Tooltip 
                                    formatter={currencyFormatter}
                                    contentStyle={STANDARD_TOOLTIP_STYLE}
                                  />
                                  <Line 
                                    type="monotone" 
                                    dataKey="totalBalance" 
                                    name="Total Balance" 
                                    strokeWidth={3} 
                                    dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 3 }}
                                    activeDot={{ r: 5, fill: "hsl(var(--primary))", strokeWidth: 2 }}
                                    stroke="hsl(var(--primary))"
                                  />
                                </LineChart>
                              </ResponsiveContainer>
                            </div>
                            <div className="mt-4" data-testid="debt-payoff-insight">
                              <ChartInsight insight={debtInsight} type="info" />
                            </div>
                          </>
                        ) : (
                          <EmptyChartNotice />
                        )}
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="achievements">
              <Card className="shadow-royal hover-lift bg-white dark:bg-card">
                <CardHeader className="p-6">
                  <CardTitle className="text-sm font-medium flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Trophy className="h-5 w-5 text-primary" />
                      Your Progress Milestones
                    </span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {unlockedCount} / {totalCount} Unlocked
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 pt-0">
                  {achievements.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {achievements.map(achievement => (
                        <AchievementCard key={achievement.id} achievement={achievement} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">
                      Start tracking debts to unlock achievements!
                    </p>
                  )}
                  <div className="mt-6">
                    <Link to="/achievements">
                      <Button variant="outline" className="w-full rounded-xl">
                        <Trophy className="h-4 w-4 mr-2" />
                        View All Achievements
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>
      )}

      <OptimizeStrategyDialog
        open={optimizeDialogOpen}
        onOpenChange={setOptimizeDialogOpen}
        debts={debts.map(d => ({
          id: d.id,
          name: d.name,
          balance: d.balance,
          min: d.minimum_payment,
          apr: d.interest_rate,
          type: d.type as 'card' | 'loan'
        }))}
        currentLeftover={leftover}
        currentStrategy={strategy}
        onStrategyUpdate={(newStrategy, extraPayment) => {
          setStrategy(newStrategy);
        }}
      />
      </div>
    </SwipeablePageWrapper>
  );
};
