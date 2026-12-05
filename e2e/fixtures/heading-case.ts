/**
 * Sentence-case checking for rendered headings. See "Heading case" in AGENTS.md.
 *
 * Deliberately checks rendered text rather than source, because headings reach
 * the page several ways -- JSX literals, arrays of card definitions, strings
 * built from constants -- and only the rendered result is what a reader sees.
 */

import { DEFAULT_CATEGORIES, DEFAULT_GROUPS } from '../../src/lib/categoryRegistry';

/**
 * Budget category and group names are data, not copy. They are matched against
 * values already stored in users' budgets, so renaming them for style would
 * break that matching -- and they happen to render as headings on the Budget
 * and Reports pages. Read from the registry rather than listed here, so the
 * exemption cannot drift away from the taxonomy.
 */
const TAXONOMY = new Set<string>([
  ...DEFAULT_CATEGORIES.map((category) => category.name),
  ...DEFAULT_GROUPS.map((group) => group.name),
  // A second, older set of category strings still lives in saved budgets and in
  // the demo data (src/lib/constants.ts), and renders as the group headings on
  // the Budget page. Same reasoning: renaming them for style would stop them
  // matching what users already have stored.
  'Savings & Investments',
  'Insurance & Healthcare',
  'Personal Care',
  'Miscellaneous',
  'Debt Payments',
]);

/** Keeps its capital anywhere in a heading. */
const PROPER_NOUNS = [
  'Zero Hero', 'Zero', 'Hero', 'Zoe', 'Plaid', 'Stripe', 'Supabase',
  'Google', 'Apple', 'Chrome', 'Safari', 'Firefox', 'Android', 'iOS',
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December',
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
  'I', "I'm", "I've", "I'll", "I'd",
];

const isAcronym = (word: string) => /^[A-Z0-9]{2,}$/.test(word);
const isProperNoun = (word: string) => PROPER_NOUNS.includes(word);

/**
 * Returns the words that are capitalised when they should not be, or an empty
 * array when the heading is already sentence case.
 */
export function offendingWords(heading: string): string[] {
  const text = heading.trim();
  if (!text) return [];
  if (TAXONOMY.has(text)) return [];

  // All-caps eyebrow labels are a typographic device, not a heading.
  const letters = text.replace(/[^A-Za-z]/g, '');
  if (letters && letters === letters.toUpperCase()) return [];

  const offenders: string[] = [];
  // A new clause starts at the beginning and after . ! ? or : -- a colon counts,
  // because "Step 1: Establish your budget" reads naturally with the capital
  // and flagging it was a false positive. Lowercase after a colon is still
  // accepted; this only ever reports capitals that cannot be justified.
  let atSentenceStart = true;
  for (const token of text.split(/(\s+|[^\w'’-]+)/)) {
    if (!token) continue;
    if (!/[A-Za-z]/.test(token)) {
      if (/[.!?:]/.test(token)) atSentenceStart = true;
      else if (/[0-9]/.test(token)) atSentenceStart = false;
      continue;
    }
    if (atSentenceStart) { atSentenceStart = false; continue; }
    if (isProperNoun(token) || isAcronym(token)) continue;
    if (/[a-z][A-Z]/.test(token)) continue;           // camelCase identifier
    if (/^[A-Z]/.test(token)) offenders.push(token);
  }
  return offenders;
}
