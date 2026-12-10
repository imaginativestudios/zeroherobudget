import { test as base, expect, Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';

/** Local photo used in place of Lovable-hosted images during visual tests. */
const LOVABLE_IMAGE_STAND_IN = fileURLToPath(
  new URL('../../src/assets/product/home-evening-realistic.webp', import.meta.url),
);

type VisualTestOptions = {
  waitForFonts?: boolean;
  hideSelectors?: string[];
  maskSelectors?: string[];
  /**
   * Capture the whole scrollable page rather than just the viewport.
   *
   * Needed wherever the thing under test lives below the fold. At 320px the
   * viewport-only captures of transactions-page, transactions-table and
   * transactions-empty were byte-identical -- all three photographed the same
   * header, so the table and the empty state were not being tested at all.
   */
  fullPage?: boolean;
};

type VisualPage = Page & {
  compareScreenshot: (name: string, options?: VisualTestOptions) => Promise<void>;
  waitForPageReady: () => Promise<void>;
  gotoApp: (path: string) => Promise<void>;
};

export const test = base.extend<{
  visualPage: VisualPage;
}>({
  timezoneId: 'UTC',
  locale: 'en-US',
  reducedMotion: 'reduce',
  visualPage: async ({ page }, use) => {
    // Assets uploaded through Lovable (`*.asset.json` imports) are served from
    // /__l5e/assets-v1/... by Lovable's hosting only; the Vite dev server CI
    // runs against has no such route, so the landing hero photo rendered as a
    // broken image with its alt text and would have been baked into baselines.
    // Serve a local stand-in photo for image requests so captures show a real
    // image. Anything else (the demo video) is aborted: its <video> keeps its
    // local poster, which is all a screenshot shows anyway.
    await page.route('**/__l5e/assets-v1/**', (route) =>
      /\.(webp|png|jpe?g|avif|gif)$/i.test(new URL(route.request().url()).pathname)
        ? route.fulfill({ path: LOVABLE_IMAGE_STAND_IN, contentType: 'image/webp' })
        : route.abort(),
    );
    // Freeze demo dates before seedDemoData's first navigation, without pausing timers.
    await page.clock.setFixedTime(new Date('2026-06-15T12:00:00Z'));
    // Keep randomly selected content reproducible across fresh pages and CI runs.
    await page.addInitScript(() => {
      // InstallPromptBanner appears 3s after mount on iOS-like devices (the
      // Tablet WebKit project emulates an iPad), which races the capture and
      // made baselines flip between runs. Start every visual test with it
      // dismissed, exactly as the banner's own close button records it.
      try { localStorage.setItem('pwa-banner-dismissed', 'true'); } catch { /* storage blocked */ }
      let seed = 20260615;
      Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    });
    const visualPage = page as VisualPage;

    // Wait for page to be fully ready (fonts, images, animations)
    visualPage.waitForPageReady = async () => {
      await page.waitForLoadState('networkidle');
      
      // Wait for fonts to load
      await page.evaluate(() => document.fonts.ready);
      
      // Let delayed Framer Motion entrances and springs reach their final transforms.
      await page.waitForTimeout(1500);
      
      // Disable CSS animations for consistency
      await page.addStyleTag({
        content: `
          *, *::before, *::after {
            caret-color: transparent !important;
            animation: none !important;
            animation-duration: 0s !important;
            animation-delay: 0s !important;
            transition-duration: 0s !important;
            transition-delay: 0s !important;
          }
        `,
      });
    };

    // Navigate to a route that lives behind Layout.tsx's demo/auth gate, and
    // refuse to continue if the app bounced us to /auth.
    //
    // Without this check a gated route silently renders the sign-in modal, the
    // screenshot succeeds, and --update-snapshots writes that modal in as the
    // approved appearance of the page. That is not hypothetical: the first
    // batch of Linux baselines contained 69 files that were the same four
    // pictures of this modal, because the spec navigated to /explore-demo --
    // a route that does not exist -- and never noticed.
    //
    // Fail loudly here so the mistake can never reach a baseline again.
    visualPage.gotoApp = async (path: string) => {
      await page.goto(path);
      await page.waitForLoadState('networkidle');

      const { pathname, search } = new URL(page.url());
      if (pathname.startsWith('/auth')) {
        throw new Error(
          `gotoApp("${path}") ended up at ${pathname}${search}. The app redirected to auth, ` +
            `which means demo mode was not active for this test. Call seedDemoData(page) in a ` +
            `beforeEach before navigating to gated routes. Screenshotting from here would bake ` +
            `a login modal into the baseline for "${path}".`
        );
      }
    };

    // Take and compare screenshot
    visualPage.compareScreenshot = async (name: string, options: VisualTestOptions = {}) => {
      // Click positions must not leave an unrelated link/icon in a hover state.
      await page.mouse.move(0, 0);
      await visualPage.waitForPageReady();

      // Hide dynamic content (dates, times, random values)
      if (options.hideSelectors) {
        for (const selector of options.hideSelectors) {
          await page.locator(selector).evaluateAll((elements) => {
            elements.forEach((el) => ((el as HTMLElement).style.visibility = 'hidden'));
          });
        }
      }

      // Get project name for organizing screenshots
      const projectName = base.info().project.name.toLowerCase().replace(/\s+/g, '-');
      
      await expect(page).toHaveScreenshot(`${name}-${projectName}.png`, {
        fullPage: options.fullPage ?? false,
        mask: options.maskSelectors?.map((s) => page.locator(s)) || [],
      });
    };

    await use(visualPage);
  },
});

export { expect };
