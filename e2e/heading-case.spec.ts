import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';
import { offendingWords } from './fixtures/heading-case';

/**
 * Headings are sentence case across the site. See "Heading case" in AGENTS.md.
 *
 * This existed as a mix: the landing page carried "How it works" directly above
 * "See It In Action", and across the app 162 headings were title case against
 * 37 sentence case. Checking the rendered page rather than the source catches
 * headings built from arrays and constants, not just JSX literals.
 */
test.setTimeout(180_000);

const PUBLIC = ['/', '/pricing', '/help', '/legal', '/data-privacy', '/privacy', '/terms', '/debt-payoff-calculator', '/articles', '/learn/how-i-paid-off-75k'];
const APP = ['/dashboard', '/budgets', '/debts', '/transactions', '/accounts', '/wealth',
             '/reports/net-worth', '/reports/income', '/data', '/account', '/journey', '/achievements'];

async function headingsOn(page: import('@playwright/test').Page, route: string) {
  await page.goto(route, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(700);
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('h1, h2, h3'))
      .filter((el) => {
        const rect = el.getBoundingClientRect();
        // Skip screen-reader-only headings: they describe rather than title.
        return rect.width > 0 && rect.height > 0 && !el.className.toString().includes('sr-only');
      })
      .map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim())
      .filter((text) => text.length > 0 && text.length <= 80),
  );
}

function collectOffenders(headings: string[], route: string): string[] {
  return headings
    .map((heading) => ({ heading, offenders: offendingWords(heading) }))
    .filter((row) => row.offenders.length > 0)
    .map((row) => `${route}: "${row.heading}" -> ${row.offenders.join(', ')}`);
}

test('public pages use sentence-case headings', async ({ page }) => {
  const offenders: string[] = [];
  for (const route of PUBLIC) {
    const headings = await headingsOn(page, route);
    expect(headings.length, `${route} rendered no headings`).toBeGreaterThan(0);
    offenders.push(...collectOffenders(headings, route));
  }
  expect(offenders, 'headings that are not sentence case').toEqual([]);
});

test('app pages use sentence-case headings', async ({ page }) => {
  await seedDemoData(page);
  const offenders: string[] = [];
  for (const route of APP) {
    const headings = await headingsOn(page, route);
    expect(headings.length, `${route} rendered no headings`).toBeGreaterThan(0);
    offenders.push(...collectOffenders(headings, route));
  }
  expect(offenders, 'headings that are not sentence case').toEqual([]);
});
