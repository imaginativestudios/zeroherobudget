// Date-only values (YYYY-MM-DD) are calendar days. They must show as the day
// that was saved, whatever time zone the person or the server is in.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { formatDate, formatDisplayDate, isDateInMonth, parseLocalDate } from "@/lib/dateUtils";
import { calculateNextChargeDate } from "@/lib/subscriptionDetection";
import { parseCsv, mapTransactionCsv } from "@/lib/csvUtils";
import { addDaysToKey, dayKey, daysBetweenKeys, isDayWithin, monthStartKey, todayKey } from "@/lib/api/calendarDays";

const originalZone = process.env["TZ"];
afterAll(() => {
  if (originalZone === undefined) delete process.env["TZ"];
  else process.env["TZ"] = originalZone;
});

const ZONES: [string, number][] = [
  ["America/New_York", 300],
  ["UTC", 0],
];

describe.each(ZONES)("dates in %s", (zone, januaryOffset) => {
  beforeAll(() => {
    process.env["TZ"] = zone;
  });

  test("the time zone is really in effect", () => {
    expect(new Date(2026, 0, 15).getTimezoneOffset()).toBe(januaryOffset);
  });

  test("the first day of a month shows as that day", () => {
    expect(formatDisplayDate("2026-12-01")).toBe("Dec 01, 2026");
    expect(formatDate("2026-12-01")).toBe("2026-12-01");
    expect(isDateInMonth("2026-12-01", "2026-12")).toBe(true);
    expect(isDateInMonth("2026-12-01", "2026-11")).toBe(false);
  });

  test("the last day of a month shows as that day", () => {
    expect(formatDisplayDate("2026-11-30")).toBe("Nov 30, 2026");
    expect(isDateInMonth("2026-11-30", "2026-11")).toBe(true);
    expect(isDateInMonth("2026-11-30", "2026-12")).toBe(false);
    expect(formatDisplayDate("2026-12-29")).toBe("Dec 29, 2026");
  });

  test("January 1 stays in its own year", () => {
    expect(formatDisplayDate("2027-01-01")).toBe("Jan 01, 2027");
    expect(isDateInMonth("2027-01-01", "2027-01")).toBe(true);
    expect(isDateInMonth("2027-01-01", "2026-12")).toBe(false);
    expect(parseLocalDate("2027-01-01").getFullYear()).toBe(2027);
  });

  test("a full timestamp and a Date object are read as the moment they are", () => {
    const stamp = "2026-12-29T03:30:00Z";
    expect(parseLocalDate(stamp).getTime()).toBe(Date.parse(stamp));
    // 03:30 UTC is still the evening of the 28th in New York.
    expect(formatDisplayDate(stamp)).toBe(zone === "UTC" ? "Dec 29, 2026" : "Dec 28, 2026");
    const moment = new Date(2026, 11, 29, 9, 0);
    expect(parseLocalDate(moment).getTime()).toBe(moment.getTime());
    expect(formatDate(moment)).toBe("2026-12-29");
  });

  test("the next bill date keeps its day of the month", () => {
    expect(calculateNextChargeDate("2026-12-01", "monthly")).toBe("2027-01-01");
    expect(calculateNextChargeDate("2026-12-29", "weekly")).toBe("2027-01-05");
    expect(calculateNextChargeDate("2026-01-01", "yearly")).toBe("2027-01-01");
  });

  test("an imported file keeps the day written in it", () => {
    const rows = parseCsv("date,description,amount\n2026-12-01,Rent,-1450\n12/29/2026,Groceries,-84.12\n");
    const dates = mapTransactionCsv(rows, [], []).map((t) => t.date);
    expect(dates).toEqual(["2026-12-01", "2026-12-29"]);
  });

  test("the server compares calendar days without reading its time zone", () => {
    const now = new Date("2026-12-29T02:00:00Z");
    expect(todayKey(now)).toBe("2026-12-29");
    expect(monthStartKey(now, 3)).toBe("2026-09-01");
    expect(monthStartKey(new Date("2027-01-01T00:30:00Z"), 3)).toBe("2026-10-01");
    expect(dayKey("2026-12-01")).toBe("2026-12-01");
    expect(dayKey("2026-12-01T04:00:00+00:00")).toBe("2026-12-01");
    expect(dayKey(null)).toBe("");
    expect(isDayWithin("2026-09-01", "2026-09-01", "2026-12-29")).toBe(true);
    expect(isDayWithin("2026-08-31", "2026-09-01", "2026-12-29")).toBe(false);
    expect(isDayWithin("", "2026-09-01", "2026-12-29")).toBe(false);
    expect(addDaysToKey("2026-12-29", 14)).toBe("2027-01-12");
    expect(daysBetweenKeys("2026-12-29", "2027-01-01")).toBe(3);
    expect(daysBetweenKeys("2026-12-29", "2026-12-29")).toBe(0);
  });
});
