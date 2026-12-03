import type { PayType } from '@/hooks/useHeroProfile';

/** Full-time year: 40 hours a week x 52 weeks. */
export const WORK_HOURS_PER_YEAR = 2080;

/** Converts a yearly salary to an hourly rate, rounded to cents. */
export function salaryToHourly(annualSalary: number): number {
  return Math.round((annualSalary / WORK_HOURS_PER_YEAR) * 100) / 100;
}

/** Shows pay the way the person entered it: "$52,000 a year" or "$25/hour". */
export function formatPay(hourlyWage: number, payType?: PayType, annualSalary?: number | null): string {
  if (payType === 'salary' && annualSalary) return `$${annualSalary.toLocaleString('en-US')} a year`;
  return `$${hourlyWage}/hour`;
}
