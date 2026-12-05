import { translateToHumanTime } from '@/lib/debtInsights';
import { salaryToHourly } from '@/lib/payRate';
import type { PayType } from '@/hooks/useHeroProfile';

/** The same interest-to-work conversion used in onboarding and the dashboard. */
export function reclaimedWorkHours(interest: number, hourlyWage?: number | null, payType?: PayType, annualSalary?: number | null): number | null {
  const wage = payType === 'salary' && annualSalary && annualSalary > 0
    ? salaryToHourly(annualSalary)
    : hourlyWage;
  if (!wage || !Number.isFinite(wage) || wage <= 0) return null;
  return Math.round(translateToHumanTime(interest, wage).hours);
}