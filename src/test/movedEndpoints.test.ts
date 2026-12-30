// Guards for the services that moved into the app after the live site's
// visitor-address handling was checked: the US-only rule, checkout, waitlist
// signup, beta codes, chat and the emails.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import * as React from "react";
import { describe, expect, test } from "vitest";
import { decideCheckout } from "@/lib/api/checkoutEligibility";
import { clientIp } from "@/lib/api/clientIp.server";
import { checkCountry } from "@/lib/api/geo.server";
import { renderEmail } from "@/lib/api/email.server";
import { DeletionCodeEmail } from "@/lib/api/emails/deletion-code";
import { SignupWelcomeEmail, signupGreeting, signupWelcomeText } from "@/lib/api/emails/signup-welcome";
import { WaitlistWelcomeEmail } from "@/lib/api/emails/waitlist-welcome";
import { callerIdentity } from "@/lib/api/rateLimit.server";
import { encodeForm } from "@/lib/api/stripe.server";
import {
  createWaitlistConfirmationToken,
  hashWaitlistConfirmationToken,
  isWaitlistConfirmationToken,
} from "@/lib/api/waitlistConfirmation";

const root = path.resolve(__dirname, "../..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const handler = (name: string) => read(`src/lib/api/${name}.server.ts`);
const request = (headers: Record<string, string>) => new Request("https://zeroherobudget.com/api/x", { headers });
const count = (source: string, needle: string) => source.split(needle).length - 1;

describe("visitor address", () => {
  test("comes only from the headers the host sets, never from x-forwarded-for", () => {
    expect(clientIp(request({ "cf-connecting-ip": "8.8.8.8", "x-forwarded-for": "1.2.3.4" }))).toBe("8.8.8.8");
    expect(clientIp(request({ "x-real-ip": "8.8.4.4", "x-forwarded-for": "1.2.3.4" }))).toBe("8.8.4.4");
    expect(clientIp(request({ "x-forwarded-for": "1.2.3.4", "true-client-ip": "1.2.3.4" }))).toBeNull();
  });

  test("private and malformed addresses are not accepted", () => {
    for (const ip of ["10.0.0.1", "192.168.1.5", "127.0.0.1", "not-an-ip", "::1"]) {
      expect(clientIp(request({ "cf-connecting-ip": ip })), ip).toBeNull();
    }
    expect(clientIp(request({ "cf-connecting-ip": "2001:4860:4860::8888" }))).toBe("2001:4860:4860::8888");
  });

  test("a signed-out caller cannot pick their own rate limit bucket", () => {
    const real = callerIdentity(request({ "cf-connecting-ip": "8.8.8.8" }));
    expect(callerIdentity(request({ "cf-connecting-ip": "8.8.8.8", "x-forwarded-for": "1.2.3.4" }))).toBe(real);
    expect(real).toBe("ip:8.8.8.8");
    expect(callerIdentity(request({ "cf-connecting-ip": "8.8.8.8" }), "user-1")).toBe("user:user-1");
  });

  test("no app endpoint reads x-forwarded-for", () => {
    for (const file of readdirSync(path.join(root, "src/lib/api")).filter((f) => f.endsWith(".ts"))) {
      if (file === "clientIp.server.ts") continue;
      expect(read(`src/lib/api/${file}`).toLowerCase(), file).not.toMatch(/get\(["']x-forwarded-for/);
    }
  });

  test("the US-only rule fails closed when the host gives no address", () => {
    const geo = read("src/lib/api/geo.server.ts");
    expect(geo).toContain('return { ip: null, country: null, allowed: false, reason: "no-ip" }');
    // The one exception is the local development server.
    expect(geo).toContain("if (import.meta.env.DEV) return");
    const checkout = handler("createCheckout");
    // Checkout reaches Stripe's customer list only through the shared lookup.
    expect(checkout).not.toContain("stripe.customers.list(");
    expect(checkout.indexOf("listPastSubscriptions(stripe, email)")).toBeGreaterThan(checkout.indexOf("checkCountry(req)"));
    expect(checkout.indexOf("checkCountry(req)")).toBeGreaterThanOrEqual(0);
    expect(checkout).toContain("GEO_BLOCKED");
  });
});

describe("US-only rule", () => {
  test("uses the country the host reports for the visitor", async () => {
    expect(await checkCountry(request({ "cf-connecting-ip": "8.8.8.8", "cf-ipcountry": "US" }))).toEqual({
      ip: "8.8.8.8",
      country: "US",
      allowed: true,
    });
    expect(await checkCountry(request({ "cf-connecting-ip": "8.8.8.8", "cf-ipcountry": "SE" }))).toEqual({
      ip: "8.8.8.8",
      country: "SE",
      allowed: false,
      reason: "country-not-allowed",
    });
  });
});

describe("checkout", () => {
  const sub = (status: string, customerId = "cus_1") => ({ status, customerId });

  test("a first-time customer gets a trial", () => {
    expect(decideCheckout([])).toEqual({ kind: "checkout", trial: true });
  });

  test("anyone who has subscribed before can buy, but without a trial", () => {
    for (const status of ["canceled", "incomplete_expired", "incomplete"]) {
      expect(decideCheckout([sub(status)]), status).toEqual({ kind: "checkout", trial: false });
    }
  });

  test("a current plan blocks checkout, whichever customer record holds it", () => {
    for (const status of ["active", "trialing"]) {
      expect(decideCheckout([sub("canceled"), sub("past_due"), sub(status, "cus_2")]).kind, status).toBe("already_subscribed");
    }
  });

  test("an unresolved plan goes to the billing portal of the customer that holds it", () => {
    for (const status of ["past_due", "unpaid", "paused"]) {
      expect(decideCheckout([sub("canceled"), sub(status, "cus_2")]), status).toEqual({ kind: "billing_portal", customerId: "cus_2" });
    }
  });

  test("checkout asks Stripe for canceled subscriptions too, and only for a confirmed email", () => {
    const source = handler("createCheckout");
    // The lookup is shared with the subscription check, so both see the same plans.
    const shared = read("src/lib/api/pastSubscriptions.server.ts");
    expect(count(shared, "subscriptions.list(")).toBe(1);
    expect(shared).toContain('status: "all"');
    expect(count(source, "subscriptions.list(")).toBe(0);
    const confirmed = source.indexOf("confirmedEmail(user)");
    const lookup = source.indexOf("listPastSubscriptions(stripe, email)");
    expect(confirmed).toBeGreaterThanOrEqual(0);
    expect(lookup).toBeGreaterThan(confirmed);
    expect(source.slice(confirmed, lookup)).toContain("EMAIL_NOT_CONFIRMED");
    expect(source).not.toContain("email: user.email");
  });

  test("a checkout session is sent in Stripe's bracketed form encoding", () => {
    const form = encodeForm({
      customer_email: "a@example.com",
      customer: undefined,
      line_items: [{ price_data: { currency: "usd", unit_amount: 1000, recurring: { interval: "month" } }, quantity: 1 }],
      subscription_data: { metadata: { user_id: "u1" }, trial_period_days: 7 },
    });
    expect(Object.fromEntries(form)).toEqual({
      customer_email: "a@example.com",
      "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][unit_amount]": "1000",
      "line_items[0][price_data][recurring][interval]": "month",
      "line_items[0][quantity]": "1",
      "subscription_data[metadata][user_id]": "u1",
      "subscription_data[trial_period_days]": "7",
    });
  });
});

describe("waitlist signup", () => {
  const source = handler("subscribeWaitlist");
  const template = read("src/lib/api/emails/waitlist-welcome.tsx");

  test("never reads or delivers unsubscribe tokens", () => {
    for (const banned of ["unsubscribe_token", "unsubscribeUrl", "List-Unsubscribe"]) expect(source).not.toContain(banned);
    expect(template).not.toContain("unsubscribeUrl");
  });

  test("confirmation tokens are random, URL-safe, and stored only as digests", async () => {
    const token = createWaitlistConfirmationToken();
    const other = createWaitlistConfirmationToken();
    expect(isWaitlistConfirmationToken(token)).toBe(true);
    expect(token).not.toBe(other);
    expect(isWaitlistConfirmationToken("not-a-token")).toBe(false);
    const digest = await hashWaitlistConfirmationToken(token);
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashWaitlistConfirmationToken(token)).toBe(digest);
    expect(await hashWaitlistConfirmationToken(other)).not.toBe(digest);
    // The backend copy still confirms the links this one creates.
    expect(read("src/lib/api/waitlistConfirmation.ts")).toBe(read("supabase/functions/_shared/waitlistConfirmation.ts"));
  });

  test("addresses stay pending until the emailed link is used", () => {
    expect(source).toContain("confirmation_token_hash: confirmationTokenHash");
    expect(source).toContain("confirmation_expires_at: confirmationExpiresAt");
    expect(template).toContain("confirmationUrl");
    expect(template).toContain("Your address will not be added to the list");
  });

  test("is rate limited by visitor address before anything else happens", () => {
    expect(source.indexOf("await checkRateLimit(")).toBeLessThan(source.indexOf("req.json()"));
    expect(source).toContain("callerIdentity(req)");
  });

  test("never looks up, deletes or reveals a row by the submitted address", () => {
    for (const banned of [".upsert(", '.select("id, confirmed_at', '.eq("email"', "emailId", '.lt("confirmation_expires_at"']) {
      expect(source).not.toContain(banned);
    }
    expect(source).toContain(".insert({");
    expect(source).toContain('dbError?.code === "23505"');
    // The only row it may delete is the one it just created, when its email
    // could not be sent.
    expect(count(source, ".delete()")).toBe(1);
    const cleanup = source.indexOf(".delete()");
    expect(source.slice(cleanup, cleanup + 80)).toContain('.eq("id", signupData.id)');
    // Every accepted request gets the same reply.
    expect(count(source, "return genericResponse();")).toBe(3);
  });
});

describe("beta invitation codes", () => {
  const source = handler("redeemBetaCode");

  test("attempts are limited by visitor address, and codes are checked only for a signed-in caller", () => {
    const limit = source.indexOf("await checkRateLimit(");
    const signedOutReturn = source.indexOf("if (!userId)");
    const lookup = source.indexOf('.from("beta_invite_codes")');
    expect(limit).toBeGreaterThanOrEqual(0);
    expect(signedOutReturn).toBeGreaterThan(limit);
    expect(lookup).toBeGreaterThan(signedOutReturn);
    expect(source.slice(signedOutReturn, lookup)).toContain("status: 401");
    expect(source).not.toContain("userGranted: false");
  });

  test("administrators are rejected before an invitation use is consumed", () => {
    const roleLookup = source.indexOf('.from("user_roles")');
    const rejection = source.indexOf("Administrators cannot redeem beta invitations");
    const claim = source.indexOf('admin.rpc("claim_beta_invite_use"');
    expect(roleLookup).toBeGreaterThanOrEqual(0);
    expect(rejection).toBeGreaterThan(roleLookup);
    expect(claim).toBeGreaterThan(rejection);
  });
});

describe("emails", () => {
  test("the welcome greets by trimmed first name, with the agreed wording", () => {
    expect(signupGreeting("  Sam ")).toBe("Hi Sam,");
    expect(signupGreeting("   ")).toBe("Hi there,");
    expect(signupGreeting(null)).toBe("Hi there,");
    expect(signupWelcomeText("Sam")).toBe(
      "Hi Sam,\n\nThank you so much for signing up for Zero Hero! I'm Gina, and I built it after we paid off more than $75K in debt. It took us four years, and I wish we'd had something like this back then.\n\nIf you ever have a question, an idea, or just want to tell me how your plan is going, reply to this email anytime. It comes straight to me and I read every one.\n\nThank you!\n\nGina Bartley\nFounder, Zero Hero\n\nPS: Zero Hero will never email you to ask for your password.",
    );
    expect(signupWelcomeText(null).startsWith("Hi there,\n\n")).toBe(true);
    expect(signupWelcomeText(null)).not.toMatch(/https?:|\.png/);
    expect(/[\u2013\u2014]|\p{Extended_Pictographic}/u.test(signupWelcomeText(null))).toBe(false);
  });

  test("the welcome is limited per account, claimed once, and released when sending fails", () => {
    const source = handler("sendSignupWelcome");
    const auth = source.indexOf("auth.getUser()");
    const limit = source.indexOf("await checkRateLimit(");
    const claim = source.indexOf('.is("welcome_email_sent_at", null)');
    const send = source.indexOf("sendEmail(");
    expect(auth).toBeGreaterThanOrEqual(0);
    expect(limit).toBeGreaterThan(auth);
    expect(source.slice(limit, claim)).toContain("callerIdentity(req, user.id)");
    expect(claim).toBeGreaterThan(limit);
    expect(send).toBeGreaterThan(claim);
    expect(source).toContain("update({ welcome_email_sent_at: null })");
    expect(source).not.toContain("req.json");
  });

  test("the deletion code goes only to the signed-in account's own address", () => {
    const source = handler("sendDeletionCode");
    expect(source.indexOf("email !== user.email")).toBeLessThan(source.indexOf("sendEmail("));
    expect(source.indexOf("email !== user.email")).toBeGreaterThan(source.indexOf("auth.getUser()"));
  });

  test("household invitations stay switched off", () => {
    const source = handler("sendInvitation");
    expect(source).toContain("Household sharing is coming soon");
    expect(source).not.toContain("sendEmail(");
  });

  test("every email sets a reply address, and the log accepts the same types as the backend", () => {
    for (const name of ["subscribeWaitlist", "sendDeletionCode", "sendSignupWelcome"]) {
      const source = handler(name);
      expect(count(source, "replyTo:"), name).toBe(count(source, "sendEmail("));
    }
    expect(read("src/lib/api/email.server.ts")).toContain("reply_to: email.replyTo");
    const types = (file: string) => read(file).match(/export type EmailType = ([^;]+);/)?.[1];
    expect(types("src/lib/api/emailLogger.server.ts")).toBe(types("supabase/functions/_shared/emailLogger.ts"));
  });

  test("each template renders to a complete HTML email", async () => {
    const waitlist = await renderEmail(
      React.createElement(WaitlistWelcomeEmail, { email: "a@example.com", confirmationUrl: "https://example.com/confirm?token=abc" }),
    );
    expect(waitlist).toContain("<!DOCTYPE");
    expect(waitlist).toContain("https://example.com/confirm?token=abc");
    const code = await renderEmail(React.createElement(DeletionCodeEmail, { code: "123456" }));
    expect(code).toContain("123456");
    const welcome = await renderEmail(React.createElement(SignupWelcomeEmail, { firstName: "Sam" }));
    expect(welcome).toContain("Hi Sam,");
  });
});
