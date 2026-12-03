import { Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

/**
 * Household sharing is not usable yet: budgets and debts live in each person's
 * own browser storage and are never shared. The tables, invite codes and
 * /accept-invite stay in place; this page only says it's coming soon.
 */
export function Household() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-foreground">Household</h1>
      <Card className="bg-white dark:bg-card" data-testid="household-coming-soon">
        <CardContent className="flex flex-col items-start gap-4 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg bg-primary/10 p-3">
              <Users className="h-6 w-6 text-primary" aria-hidden="true" />
            </div>
            <Badge variant="secondary">Coming soon</Badge>
          </div>
          <h2 className="text-xl font-semibold text-foreground">Household sharing is coming soon</h2>
          <p className="max-w-prose text-foreground">
            Soon you'll be able to share a budget and debt plan with a partner or family member. For now, your budget and debt plan are yours alone.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
