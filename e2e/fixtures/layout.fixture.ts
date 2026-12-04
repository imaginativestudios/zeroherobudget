import type { Page } from '@playwright/test';

/**
 * Wait until web fonts have loaded, before measuring anything about layout.
 *
 * Text laid out in a fallback font has different metrics, so any assertion on a
 * bounding box, a client rect or scrollWidth is racing font load. Measured on
 * the landing page's trust strip at 1024px:
 *
 *   immediately        height=74  fonts=loading
 *   after fonts.ready  height=50  fonts=loaded
 *   after +1500ms      height=50  (no further change)
 *
 * That 74 is the number that made "hero at 1024px" fail on macOS and flake on
 * CI. retries: 2 was hiding it -- the test failed its first attempt and passed
 * on retry, so the run reported success with a flaky count of 1.
 *
 * This waits on document.fonts.ready rather than sleeping: a fixed timeout
 * either wastes time or is too short on a loaded runner, and it does not say
 * what it is waiting for. e2e/fixtures/visual.fixture.ts already does the same
 * thing for screenshots, which is why the visual suite was stable while these
 * layout assertions were not.
 */
export async function waitForFonts(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
}
