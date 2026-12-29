/**
 * One shared rule for whether an imported CSV row is money in or money out.
 * Used by both importers: mapTransactionCsv (Transactions page) and
 * applyMapping (import wizard in Data management).
 *
 * Checked in this order:
 *  1. A direction column (flow, direction, type, transaction type) with a clear value.
 *  2. Separate debit and credit columns (also withdrawal and deposit).
 *  3. An amount column that has some negative amounts: negative is out, positive is in.
 *  4. An amount column with only positive amounts: out, except income categories.
 */
import { DEFAULT_CATEGORIES, DEFAULT_GROUPS } from './categoryRegistry';

export type MoneyFlow = 'in' | 'out';
export type DirectionRule = 'direction-column' | 'debit-credit' | 'signed-amount' | 'positive-only';

export interface MoneyColumns {
  /** Index of the single amount column, or -1. */
  amount: number;
  debit: number[];
  credit: number[];
  direction: number[];
  /** Index of the category column, or -1. */
  category: number;
}

export interface ResolvedMoney {
  /** Always zero or positive; 0 means no usable amount was found. */
  amount: number;
  flow: MoneyFlow;
  rule: DirectionRule;
}

const IN_VALUES = new Set(['in', 'income', 'credit', 'deposit']);
const OUT_VALUES = new Set(['out', 'expense', 'debit', 'withdrawal', 'sale']);
const DIRECTION_HEADERS = new Set(['flow', 'direction', 'type', 'transaction type']);
const DEBIT_HEADER = /^(debit|withdrawal)s?( amount)?$/;
const CREDIT_HEADER = /^(credit|deposit)s?( amount)?$/;
const AMOUNT_HEADERS = ['amount', 'transaction amount'];
const CATEGORY_HEADERS = ['category', 'transaction category'];

const normalize = (value: string | undefined): string =>
  String(value ?? '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');

/**
 * Reads a money value the same way for every column: "1,200.00", "$45.10",
 * "(20.00)", "-25.50", "18.99%" and "1500 USD" all work. Returns a signed number, or null when the
 * cell holds no number.
 */
export function parseMoney(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  let text = String(raw ?? '').trim().replace(/\u2212/g, '-');
  if (!text) return null;

  let negative = false;
  const inParens = /^\((.*)\)$/.exec(text);
  if (inParens) {
    negative = true;
    text = inParens[1] ?? '';
  }
  text = text.replace(/[$€£,\s]/g, '');
  // A percent sign or a short unit around the number ("18.99%", "1500 USD",
  // "USD 45.10", "45.10 CR") is not part of the value. DR marks a debit.
  text = text.replace(/%$/, '').replace(/^[A-Za-z]{1,4}(?=[-+.\d])/, '');
  const unit = /[\d.]([A-Za-z]{1,4})$/.exec(text)?.[1];
  if (unit) {
    text = text.slice(0, -unit.length);
    if (unit.toLowerCase() === 'dr') negative = true;
  }
  if (text.startsWith('-') || text.endsWith('-')) {
    negative = true;
    text = text.replace(/^-|-$/g, '');
  } else if (text.startsWith('+')) {
    text = text.slice(1);
  }
  if (!/^(\d+\.?\d*|\.\d+)$/.test(text)) return null;

  const value = parseFloat(text);
  if (!Number.isFinite(value)) return null;
  return negative ? -value : value;
}

/** Money in or out from a direction column's value, or null when it is not clear. */
export function readDirection(raw: string | undefined): MoneyFlow | null {
  const value = normalize(raw);
  if (IN_VALUES.has(value)) return 'in';
  if (OUT_VALUES.has(value)) return 'out';
  return null;
}

const INCOME_GROUP_IDS = new Set(DEFAULT_GROUPS.filter((g) => g.isIncome).map((g) => g.id));
const INCOME_CATEGORY_NAMES = new Set([
  ...DEFAULT_GROUPS.filter((g) => g.isIncome).map((g) => g.name.toLowerCase()),
  ...DEFAULT_CATEGORIES.filter((c) => INCOME_GROUP_IDS.has(c.groupId)).map((c) => c.name.toLowerCase()),
]);

/** True for "Income" and the app's own income categories. */
export function isIncomeCategory(category: string | undefined): boolean {
  return INCOME_CATEGORY_NAMES.has(String(category ?? '').trim().toLowerCase());
}

/**
 * Finds the columns the rule reads. `overrides` lets the wizard pass the
 * columns the person mapped; an amount mapped onto a debit or credit column
 * is read through rule 2 so both columns count.
 */
export function findMoneyColumns(
  headers: string[],
  overrides: { amount?: number; category?: number } = {},
): MoneyColumns {
  const names = headers.map(normalize);
  const indexesWhere = (test: (name: string) => boolean) =>
    names.flatMap((name, index) => (test(name) ? [index] : []));
  const firstOf = (keys: string[]) => {
    for (const key of keys) {
      const index = names.indexOf(key);
      if (index >= 0) return index;
    }
    return -1;
  };

  const debit = indexesWhere((name) => DEBIT_HEADER.test(name));
  const credit = indexesWhere((name) => CREDIT_HEADER.test(name));
  let amount = overrides.amount ?? firstOf(AMOUNT_HEADERS);
  if (debit.includes(amount) || credit.includes(amount)) amount = -1;

  return {
    amount,
    debit,
    credit,
    direction: indexesWhere((name) => DIRECTION_HEADERS.has(name)),
    category: overrides.category ?? firstOf(CATEGORY_HEADERS),
  };
}

const cell = (row: string[], index: number): string | undefined => (index >= 0 ? row[index] : undefined);

const firstAmount = (row: string[], indexes: number[]): number => {
  for (const index of indexes) {
    const value = Math.abs(parseMoney(row[index]) ?? 0);
    if (value > 0) return value;
  }
  return 0;
};

/** True for the rules that only guess from the amount, which the swap choice may flip. */
export function isAmountRule(rule: DirectionRule): boolean {
  return rule === 'signed-amount' || rule === 'positive-only';
}

/**
 * Applies the shared rule to every data row of one file. `swap` flips money in
 * and money out for the rows rule 3 or 4 decided (card files that list
 * purchases as positive).
 */
export function resolveMoney(
  rows: string[][],
  columns: MoneyColumns,
  options: { swap?: boolean } = {},
): ResolvedMoney[] {
  const signedAmounts = rows.map((row) => parseMoney(cell(row, columns.amount)));
  const fileHasNegatives = signedAmounts.some((value) => value !== null && value < 0);
  const flip = (flow: MoneyFlow): MoneyFlow => (options.swap ? (flow === 'in' ? 'out' : 'in') : flow);

  return rows.map((row, index): ResolvedMoney => {
    const signed = signedAmounts[index] ?? null;
    const debit = firstAmount(row, columns.debit);
    const credit = firstAmount(row, columns.credit);

    let stated: MoneyFlow | null = null;
    for (const column of columns.direction) {
      stated = readDirection(row[column]);
      if (stated) break;
    }

    if (stated) {
      const fromSplit = stated === 'out' ? debit || credit : credit || debit;
      return { amount: signed ? Math.abs(signed) : fromSplit, flow: stated, rule: 'direction-column' };
    }

    if (debit > 0 || credit > 0) {
      const net = credit - debit;
      return { amount: Math.abs(net), flow: net > 0 ? 'in' : 'out', rule: 'debit-credit' };
    }

    if (fileHasNegatives) {
      const value = signed ?? 0;
      return { amount: Math.abs(value), flow: flip(value < 0 ? 'out' : 'in'), rule: 'signed-amount' };
    }

    const income = isIncomeCategory(cell(row, columns.category));
    return { amount: Math.abs(signed ?? 0), flow: flip(income ? 'in' : 'out'), rule: 'positive-only' };
  });
}

/** Counts for messages such as "3 money in, 12 money out". */
export function countFlows(items: { flow: MoneyFlow }[]): { moneyIn: number; moneyOut: number } {
  const moneyIn = items.filter((item) => item.flow === 'in').length;
  return { moneyIn, moneyOut: items.length - moneyIn };
}
