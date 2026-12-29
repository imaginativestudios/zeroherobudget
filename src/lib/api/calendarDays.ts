// Calendar-day comparisons on YYYY-MM-DD text. Nothing here reads the local
// time zone, so the server gives the same answer wherever it runs.

const DAY_MS = 24 * 60 * 60 * 1000;

/** The YYYY-MM-DD part of a stored date or timestamp, or "" when there is none. */
export function dayKey(value: unknown): string {
  const text = typeof value === "string" ? value.trim().slice(0, 10) : "";
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
}

/** Today's calendar day (UTC) for a given moment. */
export function todayKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/** The calendar day a number of days after another. */
export function addDaysToKey(key: string, days: number): string {
  return new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** The first day of the month a number of months before the given moment. */
export function monthStartKey(now: Date, monthsBack: number): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsBack, 1)).toISOString().slice(0, 10);
}

/** Whole days from one calendar day to another. */
export function daysBetweenKeys(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** True when the day is known and falls on or between the two days. */
export function isDayWithin(key: string, first: string, last: string): boolean {
  return key !== "" && key >= first && key <= last;
}
