import { assert } from "https://deno.land/std@0.224.0/assert/mod.ts";
import * as React from "npm:react@18.3.1";
import { renderAsync } from "npm:@react-email/components@0.0.22";
import { SubscriptionWelcomeEmail } from "./_templates/subscription-welcome.tsx";

const render = (props: Record<string, unknown>) =>
  renderAsync(
    React.createElement(SubscriptionWelcomeEmail, {
      email: "a@example.com",
      planType: "monthly",
      planDisplayName: "Monthly Plan",
      amount: 5,
      dashboardUrl: "https://example.com/dashboard",
      portalUrl: "https://example.com/account",
      ...props,
      // deno-lint-ignore no-explicit-any
    } as any),
    { plainText: true },
  ).then((text) => text.replace(/\s+/g, " "));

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
