import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Reads a date-only string (YYYY-MM-DD) as that calendar day in the person's
 * own time zone. `new Date('2026-12-29')` means midnight UTC, which is the
 * evening of the 28th in the US. Date objects and full timestamps are read as
 * they are.
 */
export function parseLocalDate(date: Date | string): Date {
  if (typeof date === 'string') {
    const text = date.trim();
    if (DATE_ONLY.test(text)) return parseISO(text);
  }
  return new Date(date);
}

export function formatDate(date: Date | string): string {
  return format(parseLocalDate(date), 'yyyy-MM-dd');
}

export function formatDisplayDate(date: Date | string): string {
  return format(parseLocalDate(date), 'MMM dd, yyyy');
}

export function getCurrentMonth(): string {
  return format(new Date(), 'yyyy-MM');
}

export function getMonthRange(monthStr: string): { start: Date; end: Date } {
  const [year = NaN, month = NaN] = monthStr.split('-').map(Number);
  const date = new Date(year, month - 1, 1);
  return {
    start: startOfMonth(date),
    end: endOfMonth(date)
  };
}

export function isDateInMonth(date: string, monthStr: string): boolean {
  const transactionDate = parseLocalDate(date);
  const { start, end } = getMonthRange(monthStr);
  return isWithinInterval(transactionDate, { start, end });
}

export function formatMonthDisplay(monthStr: string): string {
  const [year = NaN, month = NaN] = monthStr.split('-').map(Number);
  return format(new Date(year, month - 1, 1), 'MMMM yyyy');
}
