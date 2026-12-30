import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import * as React from "npm:react@18.3.1";
import { renderAsync } from "npm:@react-email/components@0.0.22";
import { SubscriptionWelcomeEmail } from "./_templates/subscription-welcome.tsx";

import { EMAIL_IMAGES } from "./_templates/founder-signoff.tsx";

const element = (props: Record<string, unknown>) =>
    React.createElement(SubscriptionWelcomeEmail, {
      email: "a@example.com",
      planType: "monthly",
      planDisplayName: "Monthly Plan",
      amount: 5,
      dashboardUrl: "https://example.com/dashboard",
      portalUrl: "https://example.com/account",
      ...props,
      // deno-lint-ignore no-explicit-any
    } as any);

const render = (props: Record<string, unknown>) =>
  renderAsync(element(props), { plainText: true }).then((text) => text.replace(/\s+/g, " "));

const renderHtml = (props: Record<string, unknown>) =>
  renderAsync(element(props)).then((html) => html.replace(/&#x27;/g, "'"));

Deno.test("trial email names the trial, the plan and the first charge", async () => {
  const text = await render({ firstName: " Sam ", isTrialing: true, trialEndDate: "2027-01-10T12:00:00Z" });
  assert(text.includes("Hi Sam,"));
  assert(text.includes("Your 7-day free trial has started"));
  assert(text.includes("Your plan: Monthly plan, $5/month"));
  assert(text.includes("Your trial ends January 10, 2027. You can cancel anytime before then and you won't be charged."));
  assert(text.includes("First charge: $5/month after your trial."));
  assert(!/[\u2013\u2014]|\p{Emoji_Presentation}/u.test(text));
});

Deno.test("active email has no trial lines and falls back to Hi there", async () => {
  const text = await render({ firstName: null, planType: "annual", amount: 50, isTrialing: false, trialEndDate: null });
  assert(text.includes("Hi there,"));
  assert(text.includes("Your subscription is active"));
  assert(text.includes("Your plan: Annual plan, $50/year"));
  assert(!text.includes("First charge") && !text.includes("trial ends"));
  assert(/go to my dashboard/i.test(text));
});

Deno.test("the letter ends with the founder sign-off, in order, before the account settings line", async () => {
  const html = await renderHtml({ firstName: "Sam", isTrialing: false, trialEndDate: null });
  const order = [
    "Thank you!",
    "Gina Bartley</strong>",
    "Founder, Zero Hero",
    EMAIL_IMAGES.signature.src,
    EMAIL_IMAGES.photo.src,
    "Need to manage your subscription?",
  ].map((piece) => html.indexOf(piece));
  assert(order.every((at) => at >= 0), "a sign-off piece is missing");
  assertEquals([...order].sort((a, b) => a - b), order);
  assert(!html.includes("PS:") && !html.includes("password"));
  assert(!/<em\b|<i\b|font-style:\s*italic/.test(html));
  assert(/go to my dashboard/i.test(html) && html.includes("From balances due to a more balanced you."));
});

Deno.test("the signature and photo carry their sizes and alt text; the logo is not used here", async () => {
  const html = await renderHtml({ firstName: null, isTrialing: false, trialEndDate: null });
  const tags = html.match(/<img\b[^>]*>/g) ?? [];
  assertEquals(tags.length, 2);
  for (const image of [EMAIL_IMAGES.signature, EMAIL_IMAGES.photo]) {
    const tag = tags.find((candidate) => candidate.includes(image.src)) ?? "";
    assert(tag.includes(`width="${image.width}"`) && tag.includes(`height="${image.height}"`), image.src);
    assert(tag.includes(`alt="${image.alt}"`), image.alt);
    assert(/display:\s*block/.test(tag) && /border:\s*0/.test(tag) && !tag.includes("border-radius"));
    assert(/^https:\/\/zeroherobudget\.com\/__l5e\/assets-v1\/[0-9a-f-]{36}\/[a-z0-9-]+\.png$/.test(image.src));
  }
  assertEquals(EMAIL_IMAGES.signature.alt, "Gina Bartley's signature");
  assertEquals(EMAIL_IMAGES.photo.alt, "Photo of Gina Bartley");
  assert(EMAIL_IMAGES.photo.src.endsWith("/gina-founder-photo-v2.png"));
});

Deno.test("the plain text names the founder, leaves the images out and has no PS", async () => {
  const text = await render({ firstName: null, isTrialing: false, trialEndDate: null });
  assert(text.includes("Hi there,"));
  assert(text.includes("Thank you! Gina Bartley Founder, Zero Hero Need to manage your subscription?"), text);
  assert(!text.includes("__l5e") && !text.includes(".png") && !/signature|Photo of/.test(text));
  assert(!text.includes("PS:"));
  assert(!/[\u2013\u2014]|\p{Emoji_Presentation}/u.test(text));
});
