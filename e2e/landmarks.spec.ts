import { test, expect } from '@playwright/test';

/** Every public page has exactly one main landmark, at least one nav, and every nav is labelled uniquely. */
const ROUTES = ['/', '/auth', '/pricing', '/legal', '/help', '/checkout-success'];

for (const route of ROUTES) {
  test(`${route} has one main and labelled navs`, async ({ page }) => {
    await page.goto(route);
    await expect(page.locator('main')).toHaveCount(1);
    const navs = page.locator('nav');
    expect(await navs.count()).toBeGreaterThanOrEqual(1);
    const labels = await navs.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || ''));
    expect(labels.every((l) => l.length > 0), `unlabelled nav on ${route}: ${JSON.stringify(labels)}`).toBe(true);
    expect(new Set(labels).size, `duplicate nav labels on ${route}`).toBe(labels.length);
  });
}
