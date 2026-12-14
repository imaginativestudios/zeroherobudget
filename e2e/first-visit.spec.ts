import { test, expect } from '@playwright/test';
import { seedDemoData } from './fixtures/demo.fixture';
import { waitForFonts } from './fixtures/layout.fixture';

test.describe('calmer first visit and demo exit', () => {
  test.setTimeout(90000);

  test('/install redirects to /', async ({ page }) => {
    await page.goto('/install');
    await expect(page).toHaveURL(/\/$/);
  });

  test('signed out on / shows no install banner, no Zoe, and the price up front', async ({ page }) => {
    await page.goto('/');
    const hero = page.getByRole('region', { name: 'Welcome to Zero Hero', exact: true });
    // Sign In lives in the header nav, not the hero. The hero holds the two
    // starting paths -- Get Started Free and Explore the demo -- and this
    // assertion still looked for Sign In inside it.
    const headerNav = page.getByRole('navigation', { name: 'Main' });
    await expect(headerNav.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible({ timeout: 30000 });
    const pricing = hero.getByRole('region', { name: 'Plan pricing' });
    await expect(pricing.getByText('$10/mo or $99/yr', { exact: true })).toBeVisible();
    await expect(pricing.getByText('Free', { exact: true })).toBeVisible();
    await expect(hero.getByRole('region', { name: 'Data protection' }).getByRole('link', { name: 'How we protect your data' })).toHaveAttribute('href', '/data-privacy');
    await expect(page.getByRole('link', { name: 'See pricing' })).toHaveAttribute('href', '/pricing');
    // The two starting paths, in order: sign up first, demo second.
    await expect(hero.getByText('Free to start, with guided setup. The demo uses sample data, no sign-up needed.')).toBeVisible();
    await expect(hero.getByRole('button', { name: 'Explore the demo', exact: true })).toHaveCount(1);
    // Sign-up is US only; visitors learn that here, not at the end of onboarding.
    const usOnly = hero.getByTestId('us-only-notice');
    await expect(usOnly).toHaveText('Zero Hero accounts are US only for now. Anyone can use the free debt calculator and the demo.');
    await expect(usOnly.getByRole('link', { name: 'debt calculator', exact: true })).toHaveAttribute('href', '/debt-payoff-calculator');
    await expect(usOnly.getByRole('button', { name: 'demo', exact: true })).toBeVisible();
    // Hold for 5 seconds, past the old 3s install banner and 1.5s Zoe timers.
    await page.waitForTimeout(5000);
    await expect(page.getByText(/Install Zero Hero/)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Open chat assistant' })).toHaveCount(0);
    await expect(page.getByText("Hi, I'm Zoe")).toHaveCount(0);
  });

  for (const width of [768, 1024]) {
    test(`hero at ${width}px: Get Started Free is not full width${width === 1024 ? ' and copy sits left of a full-height photo' : ''}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto('/');
      const hero = page.getByRole('region', { name: 'Welcome to Zero Hero', exact: true });
      const cta = hero.getByRole('button', { name: 'Get Started Free', exact: true });
      await expect(cta).toBeVisible({ timeout: 30000 });
      // Everything below measures layout, so fonts must be settled first.
      await waitForFonts(page);
      const ctaBox = (await cta.boundingBox())!;
      expect(ctaBox.width).toBeLessThan(width / 2);
      if (width === 1024) {
        const strip = hero.getByRole('region', { name: 'Data protection' });
        // From 1024px the copy lives in the left half beside a full-height photo.
        const box = (await strip.boundingBox())!;
        expect(box.x + box.width).toBeLessThanOrEqual(width / 2);
        const photo = (await hero.getByRole('img', { name: /Zero Hero dashboard open on her laptop/ }).boundingBox())!;
        expect(photo.x).toBeGreaterThanOrEqual(width / 2 - 1);
        expect(Math.round(photo.x + photo.width)).toBe(width);
        const heroBox = (await hero.boundingBox())!;
        expect(Math.round(photo.height)).toBe(Math.round(heroBox.height));
      }
    });
  }

  test('See it in action has a visitor-controlled inline demo video', async ({ page }) => {
    await page.goto('/');
    const hero = page.getByRole('region', { name: 'Welcome to Zero Hero', exact: true });
    const video = page.locator('video[aria-label="Zero Hero product demo"]');
    await expect(video).toHaveAttribute('src', /zero-hero-product-demo\.mp4$/);
    await expect(video).toHaveAttribute('controls', '');
    await expect(video).toHaveAttribute('playsinline', '');
    await expect(video).toHaveAttribute('preload', 'metadata');
    await expect(video).not.toHaveAttribute('autoplay', '');
    await expect(hero.locator('video')).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('hero demo link opens the sample dashboard', async ({ page }) => {
    await page.goto('/');
    const hero = page.getByRole('region', { name: 'Welcome to Zero Hero', exact: true });
    await hero.getByRole('button', { name: 'Explore the demo', exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 30000 });
    await expect(page.getByRole('region', { name: 'Demo mode' })).toBeVisible({ timeout: 30000 });
  });


  test('hero trust link opens data privacy and header Sign In opens login', async ({ page }) => {
    await page.goto('/');
    const hero = page.getByRole('region', { name: 'Welcome to Zero Hero', exact: true });
    // The test name already says "header Sign In"; the locator did not.
    await page.getByRole('navigation', { name: 'Main' })
      .getByRole('button', { name: 'Sign In', exact: true })
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Sign In', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await hero.getByRole('region', { name: 'Data protection' }).getByRole('link', { name: 'How we protect your data' }).click();
    await expect(page).toHaveURL(/\/data-privacy$/);
  });

  test('Exit demo returns to / and clears sample data; bar visible at 375px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await seedDemoData(page);
    await page.goto('/dashboard');
    const bar = page.getByRole('region', { name: 'Demo mode' });
    await expect(bar).toBeVisible({ timeout: 30000 });
    await expect(bar.getByText("You're exploring sample data.")).toBeVisible();
    await bar.getByRole('button', { name: 'Exit demo' }).click();
    await expect(page).toHaveURL(/\/$/);
    const demoKeys = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('demo-hero-00000000_')));
    expect(demoKeys).toEqual([]);
    await page.goto('/dashboard');
    await expect(page.locator('#root')).not.toBeEmpty();
    await expect(page.getByRole('region', { name: 'Demo mode' })).toHaveCount(0);
    await expect(page.getByText('Chase Freedom')).toHaveCount(0);
  });
});
