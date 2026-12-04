import { test, expect } from '@playwright/test';
test.setTimeout(60_000);

// zod validates the beta code here and nowhere else in the whole app, so this
// is the entire runtime surface of the dependency. Added when moving zod 3 -> 4
// for GHSA-mrhx-c7xc-m3w5: zod 4 reshaped parts of the error surface, and this
// page reads error.issues[0], which is valid in both. The point is to prove the
// messages still reach the user rather than trusting that it typechecks.
test('beta code validation still produces zod messages', async ({ page }) => {
  await page.goto('/internal/join-beta');
  await page.waitForTimeout(1000);
  const input = page.locator('input').first();
  const submit = page.getByRole('button', { name: /unlock beta/i }).first();

  for (const [code, expected] of [['ab', /too short/i], ['bad code!', /letters, numbers/i]] as const) {
    await input.fill(code);
    await submit.click();
    await page.waitForTimeout(500);
    const body = await page.locator('body').innerText();
    console.log(`input "${code}" -> matched expected message: ${expected.test(body)}`);
    expect(body, `no zod message for "${code}"`).toMatch(expected);
  }
});
