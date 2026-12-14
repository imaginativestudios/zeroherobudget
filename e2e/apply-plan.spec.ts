import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';
import { planUpdatedMessage } from '../src/lib/planExtra';

test('plan update toast says what changed', () => {
  expect(planUpdatedMessage({ added: 300, debtFreeDate: 'Mar 2029', monthsSooner: 8 }))
    .toBe('Plan updated: $300 more a month, debt-free by Mar 2029 (8 months sooner)');
  expect(planUpdatedMessage({ added: 0, switchedTo: 'Avalanche', debtFreeDate: 'Mar 2029', monthsSooner: 1 }))
    .toBe('Plan updated: switched to Avalanche, debt-free by Mar 2029 (1 month sooner)');
  expect(planUpdatedMessage({ added: 50, debtFreeDate: '—', monthsSooner: 0 }))
    .toBe('Plan updated: $50 more a month');
});

test('Apply This Plan saves the extra payment and moves the debt-free date', async ({ page }) => {
  test.setTimeout(90000);
  await seedDemoData(page);
  await page.goto('/debts');

  const currentDate = page.getByTestId('current-debt-free-date');
  const currentMonths = page.getByTestId('current-months');
  await expect(currentDate).toHaveText(/^[A-Z][a-z]{2} \d{4}$/);
  const dateBefore = await currentDate.innerText();
  const monthsBefore = parseInt(await currentMonths.innerText(), 10);

  const extraInput = page.getByPlaceholder('0', { exact: true });
  await extraInput.fill('300');
  await page.getByRole('button', { name: 'Apply This Plan', exact: true }).click();

  // The current path now uses the saved extra, and the what-if starts over.
  await expect(page.getByTestId('plan-extra')).toContainText('Includes $300/mo you added to your plan');
  await expect(currentDate).not.toHaveText(dateBefore);
  const dateAfter = await currentDate.innerText();
  const monthsAfter = parseInt(await currentMonths.innerText(), 10);
  expect(monthsAfter).toBeLessThan(monthsBefore);
  await expect(extraInput).toHaveValue('');
  await expect(page.getByText(
    `Plan updated: $300 more a month, debt-free by ${dateAfter} (${monthsBefore - monthsAfter} months sooner)`,
    { exact: true },
  )).toBeVisible();

  // Payoff order card and payment schedule on the same page use the same date.
  await expect(page.getByText(`Debt-Free By: ${dateAfter}`)).toBeVisible();

  // Saved with the demo account, and the dashboard shows the same date.
  await page.reload();
  await expect(page.getByTestId('plan-extra')).toContainText('$300/mo');
  await expect(currentDate).toHaveText(dateAfter);
  await page.goto('/dashboard');
  const [month, year] = dateAfter.split(' ');
  await expect(page.getByTestId('hero-debt-free-date')).toContainText(new RegExp(`${month}[a-z]* ${year}`));

  // Removing it restores the earlier date.
  await page.goto('/debts');
  await page.getByTestId('plan-extra').getByRole('button', { name: /^Remove/ }).click();
  await expect(page.getByTestId('plan-extra')).toHaveCount(0);
  await expect(currentDate).toHaveText(dateBefore);
});
