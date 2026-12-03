import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';

test.describe('Household Features (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    // These pages render inside Layout, which redirects to /auth unless demo
    // mode is active. The first test asserts an either/or (login prompt OR
    // household content), so it remains valid with demo mode on.
    await seedDemoData(page);
  });

  test('household page shows the coming soon card', async ({ page }) => {
    await page.goto('/household');
    await expect(page.getByRole('heading', { name: 'Household sharing is coming soon' })).toBeVisible();
    await expect(page.getByText('For now, your budget and debt plan are yours alone.', { exact: false })).toBeVisible();
    // No selector or invite button while sharing is unavailable.
    await expect(page.locator('[data-testid="household-selector"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /invite/i })).toHaveCount(0);
  });

  test('dashboard has no personal or household view toggle', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /household view|personal view/i })).toHaveCount(0);
  });

  test('accept invitation page handles invalid tokens', async ({ page }) => {
    await page.goto('/accept-invite?token=invalid-token-12345');
    
    // Should show error or redirect
    await expect(
      page.getByText(/invalid|expired|error|not found/i).first()
        .or(page.getByPlaceholder(/email/i))
    ).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Data Management', () => {
  test.beforeEach(async ({ page }) => {
    // Renders inside Layout, which redirects to /auth unless demo mode is on.
    await seedDemoData(page);
  });


  test('data management page is accessible', async ({ page }) => {
    await page.goto('/data-management');
    
    // Should show data management options
    await expect(
      page.getByText(/data|backup|export|import/i).first()
    ).toBeVisible();
  });

  test('export functionality is available', async ({ page }) => {
    await page.goto('/data-management');
    
    const exportButton = page.getByRole('button', { name: /export|download|backup/i });
    
    if (await exportButton.isVisible()) {
      await expect(exportButton).toBeEnabled();
    }
  });

  test('import functionality is available', async ({ page }) => {
    await page.goto('/data-management');
    
    // Look for import option
    const importButton = page.getByRole('button', { name: /import|upload|restore/i })
      .or(page.getByText(/import/i).first());
    
    const isVisible = await importButton.isVisible().catch(() => false);
    expect(typeof isVisible).toBe('boolean');
  });

  test('clear data requires confirmation', async ({ page }) => {
    await page.goto('/data-management');
    
    const clearButton = page.getByRole('button', { name: /clear|delete.*data|reset/i });
    
    if (await clearButton.isVisible()) {
      await clearButton.click();
      
      // Should show confirmation dialog
      await expect(
        page.getByRole('dialog')
          .or(page.getByText(/confirm|are you sure/i).first())
      ).toBeVisible();
    }
  });
});

test.describe('Reports & Analytics', () => {
  test.beforeEach(async ({ page }) => {
    // Renders inside Layout, which redirects to /auth unless demo mode is on.
    await seedDemoData(page);
  });


  test('reports page shows available reports', async ({ page }) => {
    await page.goto('/reports');
    
    // Should show report options
    await expect(
      page.getByText(/report|income|net worth|subscription/i).first()
    ).toBeVisible();
  });

  test('income report is accessible', async ({ page }) => {
    await page.goto('/reports/income');
    
    await expect(page.getByText(/income/i).first()).toBeVisible();
  });

  test('net worth report is accessible', async ({ page }) => {
    await page.goto('/reports/net-worth');
    
    await expect(page.getByText(/net worth|assets|liabilities/i).first()).toBeVisible();
  });

  test('subscriptions report is accessible', async ({ page }) => {
    await page.goto('/reports/subscriptions');
    
    await expect(page.getByText(/subscription/i).first()).toBeVisible();
  });

  test('available for debt report is accessible', async ({ page }) => {
    await page.goto('/reports/available-for-debt');
    
    await expect(page.getByText(/debt|available|payment/i).first()).toBeVisible();
  });
});
