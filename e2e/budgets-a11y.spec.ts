import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { seedDemoData } from './fixtures/demo.fixture';
import { waitForFonts } from './fixtures/layout.fixture';

/**
 * Accessible names and target sizes on /budgets.
 *
 * The 2026-11-24 UX review found 146 of 226 buttons and 59 of 117 inputs here
 * with no accessible name: the budget-line inputs rendered as bare
 * <input value="Rent">, and every drag handle and row icon-button was
 * anonymous. Budgeting is one of the two things this product does, so that made
 * a core job unusable with a screen reader.
 *
 * Two things worth knowing before editing this file.
 *
 * 1. Do NOT open every collapsible at once to "measure more". Radix marks the
 *    rest of the document aria-hidden while a popover is open, so axe correctly
 *    skips it -- with all of them open the rule count collapsed from 55 to 0
 *    and the suite passed while testing nothing. Each overlay gets its own
 *    test, opened the way a user opens it.
 *
 * 2. axe only reports what it actually evaluated, so every check below asserts
 *    that the rule it cares about appeared in the results. Without that, the
 *    failure mode in (1) reads as a pass.
 */

// The whole A/AA ruleset, not just naming. /budgets is at zero violations, so
// anything that appears here is a regression rather than pre-existing debt.
const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.setTimeout(90_000);

/**
 * Wait until nothing on the page is still animating.
 *
 * This exists because of a real failure. The category manager check failed on
 * CI and nowhere else, reporting "Add category" at 4.09:1. The authored colour
 * measures 5.19:1, and solving the CI colour against the background gives a
 * consistent alpha of 0.885 on all three channels -- the element was rendered
 * mid-fade, so axe was measuring a blended colour, not a real one.
 *
 * Samples every element's opacity, waits, and samples again, settling only when
 * two consecutive reads match. It does NOT wait for opacity to reach 1: some
 * elements are deliberately translucent (the hover-reveal row controls sit at
 * 0), and an element that stays at 0.885 forever is a genuine contrast failure
 * that should still be reported.
 */
async function waitForAnimationsToSettle(page: Page, timeoutMs = 5000) {
  const sample = () =>
    page.evaluate(() =>
      Array.from(document.querySelectorAll('*'))
        .map((el) => getComputedStyle(el).opacity)
        .join(','),
    );
  const deadline = Date.now() + timeoutMs;
  let previous = await sample();
  while (Date.now() < deadline) {
    await page.waitForTimeout(150);
    const current = await sample();
    if (current === previous) return;
    previous = current;
  }
}

async function openBudgets(page: Page) {
  // Belt and braces alongside waitForAnimationsToSettle. Colour does not depend
  // on motion preference, so this cannot mask a real contrast failure, but it
  // removes the fades that produced one.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seedDemoData(page);
  await page.goto('/budgets');
  // Guard against measuring a redirect to /auth instead of the page.
  await expect(page).toHaveURL(/\/budgets/);
  // Wait on the group container's data attribute, not on a control: waiting for
  // an input picks up the hidden CSV file input, which is never visible, and
  // waiting for a labelled control would turn a label regression into a timeout
  // instead of a named failure.
  await page.locator('[data-budget-group]').first().waitFor({ state: 'visible' });
}

/** axe's A/AA rules, plus proof that the one we most care about ran. */
async function expectNoViolations(page: Page, where: string, mustHaveRun: string) {
  await waitForAnimationsToSettle(page);
  const results = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
  const evaluated = [...results.passes, ...results.violations, ...results.incomplete].map((r) => r.id);
  expect(evaluated, `axe never evaluated ${mustHaveRun} on ${where}`).toContain(mustHaveRun);

  // Full detail, not a summary. A truncated example tells you a rule failed but
  // not which element or why, and this suite has already produced a failure
  // that could not be reproduced outside CI -- at which point the CI output is
  // the only evidence there is, so it has to carry the colours and the
  // selector.
  const violations = results.violations.flatMap((v) =>
    v.nodes.map((n) => ({
      rule: v.id,
      impact: v.impact,
      target: n.target.join(' '),
      html: n.html.replace(/\s+/g, ' ').slice(0, 300),
      why: [...n.any, ...n.all, ...n.none]
        .map((c) => c.message)
        .join(' | ')
        .replace(/\s+/g, ' ')
        .slice(0, 400),
    })),
  );
  expect(violations, `WCAG A/AA violations on ${where}`).toEqual([]);
}

/** WCAG 2.5.8 target size. axe has no rule for it, so this stays a measurement. */
async function expectTargetsAtLeast24px(page: Page, where: string) {
  // Target size is a measurement, so fonts must be settled.
  await waitForFonts(page);
  const small = await page.evaluate(() => {
    const els = [...document.querySelectorAll('button,[role="button"],[role="switch"],a')];
    return els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        // Skip links are 1x1 until focused, then expand. Not a real target.
        if (el.className.toString().includes('sr-only')) return false;
        return r.width < 24 || r.height < 24;
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        const label = (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30);
        return `${el.tagName.toLowerCase()} "${label}" ${Math.round(r.width)}x${Math.round(r.height)}`;
      });
  });
  expect(small, `controls below the 24px minimum target size on ${where}`).toEqual([]);
}

test('/budgets has no WCAG A/AA violations', async ({ page }) => {
  await openBudgets(page);
  // A page that failed to render would otherwise pass vacuously.
  expect(await page.locator('button').count()).toBeGreaterThan(20);
  expect(await page.locator('input').count()).toBeGreaterThan(10);

  await expectNoViolations(page, '/budgets', 'button-name');
  await expectTargetsAtLeast24px(page, '/budgets');
});

test('the category manager has no WCAG A/AA violations', async ({ page }) => {
  await openBudgets(page);
  await page.getByRole('button', { name: /manage categories/i }).click();
  // The per-category visibility switches are the controls under test.
  await page.getByRole('switch').first().waitFor({ state: 'visible' });

  // button-name, not aria-toggle-field-name: Radix renders the switch as a
  // <button role="switch">, so axe checks its name under the button rule and
  // reports aria-toggle-field-name as inapplicable.
  await expectNoViolations(page, 'the category manager', 'button-name');
  await expectTargetsAtLeast24px(page, 'the category manager');
});

test('a new asset has a named delete button', async ({ page }) => {
  await openBudgets(page);
  await page.getByRole('button', { name: /add asset/i }).click();
  const del = page.getByRole('button', { name: 'Delete New Asset', exact: true }).filter({ visible: true }).last();
  await expect(del).toBeVisible();
  const box = await del.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
});
