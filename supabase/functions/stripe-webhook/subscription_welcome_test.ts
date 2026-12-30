import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import * as React from "npm:react@18.3.1";
import { renderAsync } from "npm:@react-email/components@0.0.22";
import { SubscriptionWelcomeEmail } from "./_templates/subscription-welcome.tsx";

import { EMAIL_IMAGES } from "./_templates/founder-signoff.tsx";
import { EMAIL_HEADER } from "./_templates/email-layout.tsx";
import { PaymentFailedEmail } from "./_templates/payment-failed.tsx";
import { SubscriptionCanceledEmail } from "./_templates/subscription-canceled.tsx";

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

Deno.test("the header band, signature and photo carry their sizes and alt text", async () => {
  const html = await renderHtml({ firstName: null, isTrialing: false, trialEndDate: null });
  const tags = html.match(/<img\b[^>]*>/g) ?? [];
  assertEquals(tags.length, 3);
  assert((tags[0] ?? "").includes(EMAIL_HEADER.src), "the header band comes first");
  assert(EMAIL_IMAGES.signature.src.endsWith("/gina-signature-v2.png"));
  assert(/padding:\s*40px 40px 40px 40px/.test(html), "a founder letter keeps 40px sides");
  assert(!/0D7377/i.test(html));
  for (const image of [EMAIL_HEADER, EMAIL_IMAGES.signature, EMAIL_IMAGES.photo]) {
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

// deno-lint-ignore no-explicit-any
const html = (component: any, props: Record<string, unknown>) =>
  renderAsync(React.createElement(component, props)).then((out) => out.replace(/&#x27;/g, "'"));
const visible = (out: string) => out.slice(out.indexOf("<body")).replace(/<!--.*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const year = new Date().getFullYear();

const assertSharedLook = (out: string) => {
  const tags = out.slice(out.indexOf("<body")).match(/<img\b[^>]*>/g) ?? [];
  const header = tags[0] ?? "";
  assert(header.includes(EMAIL_HEADER.src) && header.includes('width="540"') && header.includes('height="90"'));
  assert(header.includes('alt="Zero Hero"') && /display:\s*block/.test(header) && /border:\s*0/.test(header));
  assert(/background-color:\s*#EEF3F3/.test(out) && /max-width:\s*540px/.test(out));
  assert(/padding:\s*40px 32px 40px 32px/.test(out));
  assert(!/0D7377/i.test(out));
  assert(!/<em\b|<i\b|font-style:\s*italic/.test(out));
  const text = visible(out);
  assertEquals(text.split("From balances due to a more balanced you.").length - 1, 1);
  assert(text.includes(`\u00A9 ${year} Zero Hero. From balances due to a more balanced you.`), text);
  assert(!/[\u2013\u2014]|\p{Emoji_Presentation}/u.test(text), text);
};

Deno.test("payment failed uses the shared look, a red heading and the reworded reassurance", async () => {
  const out = await html(PaymentFailedEmail, {
    email: "a@example.com",
    planDisplayName: "Monthly Plan",
    planType: "monthly",
    amount: 10,
    nextRetryDate: "2027-01-10T12:00:00Z",
    portalUrl: "https://example.com/account",
    supportEmail: "info@example.com",
  });
  assertSharedLook(out);
  const text = visible(out);
  assert(text.includes("We Couldn't Process Your Payment"));
  assert(text.includes("Your data is safe. We're simply waiting for payment to restore full access."), text);
  assert(text.includes("for your Monthly Plan ($10/month), but the payment didn't go through."));
  assert(/<h1[^>]*color:\s*#dc2626/.test(out));
  assert(/Update Payment Method/.test(text) && out.includes('href="https://example.com/account"'));
});

Deno.test("subscription canceled uses the shared look, a teal heading and the reworded thanks", async () => {
  const out = await html(SubscriptionCanceledEmail, {
    email: "sam@example.com",
    planDisplayName: "Annual Plan",
    accessEndDate: null,
    pricingUrl: "https://example.com/pricing",
    supportEmail: "info@example.com",
  });
  assertSharedLook(out);
  const text = visible(out);
  assert(text.includes("Your subscription is cancelled"));
  assert(text.includes("Thank you for being part of Zero Hero, sam."));
  assert(
    text.replace(/ \./g, ".").includes("Thank you for trusting us with your Annual Plan. We hope Zero Hero helped you make progress on your debt."),
    text,
  );
  assert(!/financial adventure|light the way/.test(text));
  assert(/<h1[^>]*color:\s*#0F726A/.test(out));
  assert(text.includes("the end of your current billing period") && /Resubscribe/.test(text));
});
