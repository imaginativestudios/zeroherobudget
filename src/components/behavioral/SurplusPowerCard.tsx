/**
 * Surplus Power Card
 * 
 * Shows what is left after essentials and minimum debt payments (income
 * minus essentials minus debt minimums), and beside it the shared number for
 * money going to debt, so the two figures cannot read as contradictory.
 */

import { Zap, TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';
import { Link } from '@/lib/router-compat';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useBehavioralEngine } from '@/hooks/useBehavioralEngine';
import { useIncome } from '@/hooks/useLocalSettings';
import { cn } from '@/lib/utils';

export function SurplusPowerCard() {
  const { surplusPower, isLoading } = useBehavioralEngine();
  const [income] = useIncome();

  if (isLoading) {
    return (
      <Card className="h-full bg-white dark:bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Zap className="h-4 w-4 text-warning" />
            Left after essentials
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-3">
            <div className="h-8 bg-muted rounded w-24" />
            <div className="h-4 bg-muted rounded w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  // With no income on record there is no surplus to report. Grading an unknown
  // budget as "Needs Attention" reads as a measurement; it isn't one.
  if (!income) {
    return (
      <Card className="h-full shadow-royal hover-lift bg-white dark:bg-card">
        <CardHeader className="p-6 pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Zap className="h-5 w-5 text-warning" />
            Left after essentials
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 pt-0 space-y-3">
          <p className="text-sm text-muted-foreground leading-relaxed">
            Add your monthly income and we'll work out how much is left after
            your essentials and minimum debt payments.
          </p>
          <Button variant="ghost" size="sm" asChild className="w-full justify-between">
            <Link to="/budgets">
              Add your income
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { surplusPower: amount, surplusPercentage, isPositive, heroMessage, debtExtra } = surplusPower;

  // Derive status from surplusPercentage
  const status = !isPositive ? 'negative' 
    : surplusPercentage < 10 ? 'tight' 
    : surplusPercentage < 25 ? 'healthy' 
    : 'hero';

  const statusConfig = {
    hero: {
      color: 'text-success',
      bgColor: 'bg-success/10',
      icon: TrendingUp,
      label: 'Strong',
    },
    healthy: {
      color: 'text-success',
      bgColor: 'bg-success/10',
      icon: TrendingUp,
      label: 'Healthy',
    },
    tight: {
      color: 'text-warning',
      bgColor: 'bg-warning/10',
      icon: TrendingDown,
      label: 'Tight budget',
    },
    negative: {
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
      icon: TrendingDown,
      label: 'Needs attention',
    },
  };

  const config = statusConfig[status];
  const StatusIcon = config.icon;

  return (
    <Card className="h-full shadow-royal hover-lift bg-white dark:bg-card">
      <CardHeader className="p-6 pb-2">
        <CardTitle className="text-sm font-medium flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-warning" />
            Left after essentials
          </span>
          <span className={cn('text-xs px-2 py-0.5 rounded-full', config.bgColor, config.color)}>
            {config.label}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 pt-0 space-y-3">
        <div className="flex items-baseline gap-2">
          <span className={cn('text-3xl font-bold', config.color)} data-testid="surplus-amount">
            ${Math.abs(amount).toLocaleString()}
          </span>
          <StatusIcon className={cn('h-5 w-5', config.color)} />
        </div>
        <p className="text-xs text-muted-foreground">Before other spending and savings</p>

        <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm" data-testid="surplus-debt-extra">
          <span className="text-muted-foreground">Going to debt beyond minimums</span>
          <span className="font-semibold text-foreground">${debtExtra.toLocaleString('en-US')}/mo</span>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          {heroMessage}
        </p>

        <Button variant="ghost" size="sm" asChild className="w-full justify-between">
          <Link to="/budgets">
            Adjust Budget
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
