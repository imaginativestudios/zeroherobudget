import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';
import { waitForFonts } from './fixtures/layout.fixture';

/**
 * No route may scroll horizontally at 320px, the narrowest viewport the review
 * tests against. Seven routes did: a header row with a title on one side and a
 * button on the other that would not wrap, plus the onboarding step dots.
 *
 * Measured on documentElement rather than body: the off-canvas mobile sidebar
 * sits at a negative x, which is not overflow, so only the right edge counts.
 */
test.setTimeout(300_000);

const PUBLIC = ['/', '/pricing', '/help', '/legal', '/debt-payoff-calculator', '/onboarding?canceled=true', '/auth',
                '/onboarding', '/privacy', '/terms', '/data-privacy', '/learn/debt-strategies', '/articles', '/learn/how-i-paid-off-75k', '/checkout-success'];
const APP = ['/dashboard', '/budgets', '/debts', '/transactions', '/accounts', '/wealth',
             '/reports/net-worth', '/reports/income', '/reports/expenses', '/data', '/account', '/journey',
             '/household', '/subscriptions', '/achievements', '/learn', '/reports/available', '/reports/subscriptions'];

async function overflowOf(page: import('@playwright/test').Page, route: string) {
  await page.goto(route, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(700);
  // Fallback-font text is wider, which can read as overflow that is not real.
  await waitForFonts(page);
  return page.evaluate(() => {
    const d = document.documentElement;
    const culprits: string[] = [];
    if (d.scrollWidth > d.clientWidth) {
      for (const el of Array.from(document.querySelectorAll('*'))) {
        const b = el.getBoundingClientRect();
        if (b.width > 0 && b.right > d.clientWidth + 1 && b.left >= 0) {
          culprits.push(`${el.tagName.toLowerCase()} w=${Math.round(b.width)} "${(el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`);
        }
      }
    }
    return { scrollWidth: d.scrollWidth, clientWidth: d.clientWidth, culprits: culprits.slice(0, 3) };
  });
}

test('public routes do not scroll horizontally at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const route of PUBLIC) {
    const r = await overflowOf(page, route);
    expect(r.scrollWidth, `${route} overflows: ${r.culprits.join(' | ')}`).toBeLessThanOrEqual(r.clientWidth);
  }
});

test('app routes do not scroll horizontally at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await seedDemoData(page);
  for (const route of APP) {
    const r = await overflowOf(page, route);
    expect(r.scrollWidth, `${route} overflows: ${r.culprits.join(' | ')}`).toBeLessThanOrEqual(r.clientWidth);
  }
});
