import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';

/**
 * Accessible names on /budgets.
 *
 * The 2026-11-24 UX review found 146 of 226 buttons and 59 of 117 inputs on
 * this page with no accessible name: the budget-line inputs rendered as bare
 * <input value="Rent">, and every drag handle and row icon-button was
 * anonymous. Budgeting is one of the two things this product does, so that
 * made a core job unusable with a screen reader.
 *
 * Computes the accessible name the way a browser does, rather than asserting
 * on aria-label alone -- a button named by its text content is fine, and this
 * must not push anyone toward adding redundant labels to pass a test.
 *
 * Note on tooling: axe-core could not be made to evaluate its button-name and
 * label rules against this app when injected from a CDN (it returned zero
 * results even with runOnly set to exactly those rules). If @axe-core/playwright
 * is ever added as a dependency, prefer it over this probe.
 */
const ACCESSIBLE_NAME = `(el) => {
  const al = el.getAttribute('aria-label'); if (al && al.trim()) return al.trim();
  const lb = el.getAttribute('aria-labelledby');
  if (lb) {
    const t = lb.split(/\\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ').trim();
    if (t) return t;
  }
  if (el.id) {
    const l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
    if (l?.textContent?.trim()) return l.textContent.trim();
  }
  if (el.closest('label')?.textContent?.trim()) return el.closest('label').textContent.trim();
  const ttl = el.getAttribute('title'); if (ttl?.trim()) return ttl.trim();
  if (el.tagName === 'INPUT') { const ph = el.getAttribute('placeholder'); if (ph?.trim()) return ph.trim(); }
  const txt = (el.innerText || el.textContent || '').trim(); if (txt) return txt;
  return '';
}`;

// Seeding, navigation and expanding every group costs ~25s on its own; under
// parallel load the default 30s timeout is marginal.
test.setTimeout(90_000);

test('every control on /budgets has an accessible name', async ({ page }) => {
  await seedDemoData(page);
  await page.goto('/budgets');
  // Guard against measuring a redirect to /auth instead of the page.
  await expect(page).toHaveURL(/\/budgets/);

  // Wait for real content rather than a fixed sleep. Anchored on the group
  // container's data attribute, not on a control: waiting for an input picks
  // up the hidden CSV file input, which is never visible, and waiting for a
  // labelled control would make a label regression look like a timeout
  // instead of reporting the missing name.
  await page.locator('[data-budget-group]').first().waitFor({ state: 'visible' });

  // Open every collapsible on the page, not just the budget groups: the
  // per-category edit, delete and visibility controls live inside row popovers
  // and were all anonymous too. Done in one round-trip because fifteen
  // sequential Playwright clicks dominated the runtime and tipped the test
  // over its timeout under parallel load.
  await page.evaluate(() => {
    document
      .querySelectorAll<HTMLElement>('button[aria-expanded="false"]')
      .forEach((b) => b.click());
  });
  await page.waitForTimeout(500);

  const result = await page.evaluate((nameFnSrc) => {
    const name = eval('(' + nameFnSrc + ')');
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(el).display !== 'none';
    };
    const describe = (el: Element) =>
      `${el.tagName.toLowerCase()}[${(el.className || '').toString().split(' ').slice(0, 2).join('.')}]`;

    const buttons = [...document.querySelectorAll('button,[role="button"]')].filter(visible);
    const inputs = [...document.querySelectorAll('input,select,textarea')].filter(visible);
    return {
      totalButtons: buttons.length,
      totalInputs: inputs.length,
      unnamedButtons: buttons.filter((b) => !name(b)).map(describe),
      unnamedInputs: inputs.filter((i) => !name(i)).map(describe),
    };
  }, ACCESSIBLE_NAME);

  // Sanity: a page with no controls would pass vacuously.
  expect(result.totalButtons).toBeGreaterThan(20);
  expect(result.totalInputs).toBeGreaterThan(10);

  expect(result.unnamedButtons, 'buttons with no accessible name').toEqual([]);
  expect(result.unnamedInputs, 'inputs with no accessible name').toEqual([]);
});
