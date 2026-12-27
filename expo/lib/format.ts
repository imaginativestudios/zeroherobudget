const whole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Dollars; cents only when the amount has them, so "$1,450" and "$42.18". */
export function money(value: number): string {
  const v = Number.isFinite(value) ? value : 0;
  return Math.abs(v % 1) < 0.005 ? whole.format(Math.round(v)) : cents.format(v);
}

/** Takes an amount the way people type it ("$1,200.50", "1200,5", " 35 ") and returns dollars, or null when it is not a number. */
export function parseMoney(text: string): number | null {
  let t = text.trim().replace(/[$\s]/g, "");
  if (!t) return null;
  // A lone comma followed by one or two digits is a decimal comma; every other comma groups thousands.
  t = /^\d+,\d{1,2}$/.test(t) ? t.replace(",", ".") : t.replace(/,/g, "");
  if (!/^\d*\.?\d+$|^\d+\.$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

export function percent(value: number): string {
  return `${Math.round(value * 100) / 100}%`;
}

const dayFormat = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "short", day: "numeric" });

/** "Today", "Yesterday", or "Monday, Dec 21" for a local day key (YYYY-MM-DD). */
export function dayLabel(key: string, now: Date = new Date()): string {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((today.getTime() - date.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return dayFormat.format(date);
}

export function dayKey(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}
