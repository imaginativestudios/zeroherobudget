import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';

// Guards the de-theming pass: these strings were live user-facing copy in a
// debt app ("Welcome, hero", "Tactical Overstretch", "Kingdom Wealth Report").
// "Welcome, hero" is allowed: it is the intentional Zero Hero greeting.
// Listed individually so a failure names the one that came back.
const BANNED = [
  'The Three Oaths', 'brave adventurer', 'Kingdom Wealth Report',
  'The Atlas', 'Shadow Path', 'Tactical Overstretch', 'Strategic Surplus',
  'Reset Quest', 'End Journey', 'Point of No Return', 'Debt Crusher',
  'Your Quest', 'Surplus Power', 'Journey Log',
  'Remaining Vitality', 'Hero Move', 'The Sanctuary', 'Expand Your Kingdom',
];

const PUBLIC_ROUTES = ['/', '/pricing', '/help'];
const APP_ROUTES = [
  '/dashboard', '/journey', '/debts', '/budgets',
  '/transactions', '/reports/net-worth', '/data', '/account',
];

function assertPlain(text: string, route: string) {
  const found = BANNED.filter((phrase) =>
    text.toLowerCase().includes(phrase.toLowerCase())
  );
  expect(found, `fantasy copy on ${route}`).toEqual([]);
}

test.describe('plain-language copy', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route} uses plain language`, async ({ page }) => {
      await page.goto(route);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(400);
      assertPlain(await page.locator('body').innerText(), route);
    });
  }

  for (const route of APP_ROUTES) {
    test(`${route} uses plain language`, async ({ page }) => {
      await seedDemoData(page);
      await page.goto(route);
      // Confirm we are actually on the page and not bounced to /auth, or the
      // assertion below would pass by looking at a sign-in form.
      await expect(page).toHaveURL(new RegExp(`${route.replace(/\//g, '\\/')}`));
      await page.waitForTimeout(800);
      assertPlain(await page.locator('body').innerText(), route);
    });
  }
});
