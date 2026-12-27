import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The phone app cannot import from src/, so it carries copies of the payoff and budget rules.
// A copy that drifts would show a different debt-free date on the phone than on the website.
const shared = ['debtCalculations.ts', 'budgetMath.ts', 'strategyTarget.ts', 'debtTypes.ts'];

describe('phone app copies of the money rules', () => {
  it.each(shared)('%s matches the website', (file) => {
    const web = readFileSync(resolve(process.cwd(), 'src/lib', file), 'utf8');
    const phone = readFileSync(resolve(process.cwd(), 'expo/lib/shared', file), 'utf8');
    expect(phone).toBe(web);
  });
});
