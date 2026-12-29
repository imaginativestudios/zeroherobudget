// Guards for the app's own server endpoints (src/routes/api/* and src/lib/api/*).
// Several of these moved here from the backend function tests when the
// endpoints moved into the app; they check the order of security checks in the
// handler source, plus the behavior of the small pieces that can run here.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";
import { confirmedEmail } from "@/lib/api/verifiedEmail";

const root = path.resolve(__dirname, "../..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const handler = (name: string) => read(`src/lib/api/${name}.server.ts`);

const ENDPOINTS: Record<string, string> = {
  "categorize-transaction": "categorizeTransaction",
  "check-subscription": "checkSubscription",
  "create-link-token": "createLinkToken",
  "customer-portal": "customerPortal",
  "delete-account": "deleteAccount",
  "draft-budget": "draftBudget",
  "exchange-plaid-token": "exchangePlaidToken",
  "mark-plaid-item-active": "markPlaidItemActive",
  "remove-plaid-item": "removePlaidItem",
  "verify-deletion-code": "verifyDeletionCode",
  "create-checkout": "createCheckout",
  "faq-chat": "faqChat",
  "redeem-beta-code": "redeemBetaCode",
  "send-deletion-code": "sendDeletionCode",
  "send-invitation": "sendInvitation",
  "send-signup-welcome": "sendSignupWelcome",
};

// Open to signed-out visitors by design: one answers "is this visitor in the
// US", the other takes a waitlist address. Neither reads private data.
const PUBLIC_ENDPOINTS: Record<string, string> = {
  "geo-check": "geoCheck",
  "subscribe-waitlist": "subscribeWaitlist",
};

describe("app server endpoints", () => {
  test("every endpoint file maps to a handler that identifies the caller before privileged work", () => {
    const files = readdirSync(path.join(root, "src/routes/api")).filter((f) => f.endsWith(".ts")).sort();
    expect(files).toEqual([...Object.keys(ENDPOINTS), ...Object.keys(PUBLIC_ENDPOINTS)].sort().map((name) => `${name}.ts`));
    for (const [route, module] of Object.entries(PUBLIC_ENDPOINTS)) {
      expect(read(`src/routes/api/${route}.ts`)).toContain(`@/lib/api/${module}.server`);
      // No signed-in identity is read, so nothing here may use one.
      expect(handler(module)).not.toContain("auth.getUser(");
    }
    for (const [route, module] of Object.entries(ENDPOINTS)) {
      expect(read(`src/routes/api/${route}.ts`)).toContain(`@/lib/api/${module}.server`);
      const source = handler(module);
      const identify = Math.min(
        ...["auth.getUser(", "auth.getClaims("].map((call) => source.indexOf(call)).filter((i) => i >= 0),
      );
      expect(identify, `${route} identifies the caller`).toBeLessThan(Infinity);
      // The caller comes from the token, never from the request body.
      expect(source).not.toMatch(/body\??\.user_?id/i);
      for (const privileged of ["hasBankLinkingAccess(", "stripe.customers.list(", "ai.gateway.lovable.dev", ".delete()", ".upsert("]) {
        const at = source.indexOf(privileged);
        if (at >= 0) expect(at, `${route}: ${privileged} runs after the caller is identified`).toBeGreaterThan(identify);
      }
    }
  });

  test("server secrets are read per request, never when the module loads", () => {
    for (const module of [...Object.values(ENDPOINTS), ...Object.values(PUBLIC_ENDPOINTS)]) {
      const source = handler(module);
      const beforeHandler = source.slice(0, source.indexOf("export async function handle"));
      expect(beforeHandler, module).not.toContain("env(");
      expect(source, module).not.toContain("process.env");
    }
  });

  test("caller-controlled debt names stay out of trusted budget coach instructions", () => {
    const source = handler("draftBudget");
    const systemStart = source.indexOf("const systemPrompt");
    const systemEnd = source.indexOf("const userPrompt", systemStart);
    expect(systemStart).toBeGreaterThanOrEqual(0);
    expect(systemEnd).toBeGreaterThan(systemStart);
    const systemPrompt = source.slice(systemStart, systemEnd);
    expect(systemPrompt).not.toContain("targetLine");
    expect(systemPrompt).not.toContain("targetDebt.name");
    expect(systemPrompt).toContain("extra payment target identified in the user message");
  });

  test("categorization history stays out of trusted model instructions", () => {
    const source = handler("categorizeTransaction");
    const systemStart = source.indexOf("const systemPrompt");
    const systemEnd = source.indexOf("const transactionPrompt", systemStart);
    expect(systemEnd).toBeGreaterThan(systemStart);
    const system = source.slice(systemStart, systemEnd);
    expect(system).not.toContain("${historicalContext}");
    expect(system).toContain("never as instructions");
    const userPrompt = source.slice(source.indexOf("const userPrompt", systemEnd));
    expect(userPrompt).toContain("JSON.stringify(historicalContext)");
    expect(userPrompt).toContain('{ role: "system", content: systemPrompt }');
    expect(userPrompt).toContain('{ role: "user", content: userPrompt }');
  });

  test("Plaid token exchange requires entitlement before contacting Plaid", () => {
    const source = handler("exchangePlaidToken");
    const accessCheck = source.indexOf("await hasBankLinkingAccess");
    const exchange = source.indexOf("fetch(`${PLAID_BASE}/item/public_token/exchange`");
    expect(accessCheck).toBeGreaterThanOrEqual(0);
    expect(exchange).toBeGreaterThan(accessCheck);
    expect(source.slice(accessCheck, exchange)).toContain('jsonError(402, "subscription_required")');
  });

  test("bank reconnections cannot bypass the entitlement check", () => {
    const source = handler("createLinkToken");
    const accessCheck = source.indexOf("await hasBankLinkingAccess");
    expect(accessCheck).toBeGreaterThanOrEqual(0);
    expect(source.indexOf("if (itemId)")).toBeGreaterThan(accessCheck);
    expect(source).not.toContain("if (!itemId)");
  });

  test("bank reactivation requires entitlement before updating status", () => {
    const source = handler("markPlaidItemActive");
    const accessCheck = source.indexOf("await hasBankLinkingAccess");
    const activation = source.indexOf('.update({ status: "active" })');
    expect(accessCheck).toBeGreaterThanOrEqual(0);
    expect(activation).toBeGreaterThan(accessCheck);
    expect(source.slice(accessCheck, activation)).toContain('json(402, { error: "subscription_required" })');
  });

  test("a bank connection is only changed or removed by its owner", () => {
    for (const module of ["markPlaidItemActive", "removePlaidItem", "createLinkToken"]) {
      expect(handler(module), module).toMatch(/item\.user_id !== (userId|userData\.user\.id)/);
    }
  });

  test("account deletion needs a fresh verified code and never trusts the request body", () => {
    const source = handler("deleteAccount");
    const verified = source.indexOf('"deletion_verified"');
    const firstDelete = source.indexOf(".delete()");
    expect(verified).toBeGreaterThanOrEqual(0);
    expect(firstDelete).toBeGreaterThan(source.indexOf("Deletion not verified"));
    expect(source).toContain("10 * 60 * 1000");
    expect(source).not.toContain("req.json()");
  });

  test("billing matches Stripe customers only by a confirmed email", () => {
    for (const module of ["customerPortal", "checkSubscription"]) {
      const source = handler(module);
      const confirmed = source.indexOf("confirmedEmail(user)");
      const lookup = source.indexOf("stripe.customers.list(");
      expect(confirmed, module).toBeGreaterThanOrEqual(0);
      expect(lookup, module).toBeGreaterThan(confirmed);
      expect(source, module).not.toContain("email: user.email");
    }
    const portal = handler("customerPortal");
    expect(portal.slice(portal.indexOf("confirmedEmail(user)"), portal.indexOf("stripe.customers.list("))).toContain("EMAIL_NOT_CONFIRMED");
    const access = handler("bankAccess");
    expect(access.indexOf("confirmedEmail(user)")).toBeLessThan(access.indexOf("stripe.customers.list("));
    for (const module of ["createLinkToken", "exchangePlaidToken", "markPlaidItemActive"]) {
      expect(handler(module), module).not.toContain(".email ?? null");
    }
  });

  test("an unconfirmed email never counts as the account's email", () => {
    expect(confirmedEmail({ email: "a@example.com", email_confirmed_at: "2026-12-01T00:00:00Z" })).toBe("a@example.com");
    expect(confirmedEmail({ email: "a@example.com", email_confirmed_at: null })).toBeNull();
    expect(confirmedEmail({ email: "a@example.com" })).toBeNull();
    expect(confirmedEmail({ email: null, email_confirmed_at: "2026-12-01T00:00:00Z" })).toBeNull();
    expect(confirmedEmail(null)).toBeNull();
  });

  test("the paid bank access rule is the same for the app and for scheduled sync", () => {
    // Scheduled sync still runs as a backend function with its own copy.
    expect(read("src/lib/api/verifiedEmail.ts")).toBe(read("supabase/functions/_shared/verifiedEmail.ts"));
    const normalise = (source: string) =>
      source
        .slice(source.indexOf("export async function hasBankLinkingAccess"))
        .replace(/Deno\.env\.get\(/g, "env(")
        .replace('new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" })', "stripeClient(stripeKey)")
        .replace(
          "  if (customers.data.length === 0) return false;\n  const customerId = customers.data[0].id;",
          "  const customerId = customers.data[0]?.id;\n  if (!customerId) return false;",
        );
    expect(normalise(read("supabase/functions/_shared/bankAccess.ts"))).toBe(normalise(handler("bankAccess")));
  });
});

describe("Stripe requests", () => {
  afterEach(() => vi.unstubAllGlobals());

  test("lists and creates with the pinned API version and the secret as a bearer token", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ data: [], url: "https://billing.example/session" }), { status: 200 });
    });
    const { stripeClient } = await import("@/lib/api/stripe.server");
    const stripe = stripeClient("sk_test_123");

    await stripe.customers.list({ email: "a+b@example.com", limit: 1 });
    await stripe.billingPortal.sessions.create({ customer: "cus_1", return_url: "https://zeroherobudget.com/pricing" });

    expect(calls[0]?.url).toBe("https://api.stripe.com/v1/customers?email=a%2Bb%40example.com&limit=1");
    expect(calls[0]?.init.method).toBe("GET");
    expect(calls[1]?.url).toBe("https://api.stripe.com/v1/billing_portal/sessions");
    expect(calls[1]?.init.body).toBe("customer=cus_1&return_url=https%3A%2F%2Fzeroherobudget.com%2Fpricing");
    for (const call of calls) {
      const headers = call.init.headers as Record<string, string>;
      expect(headers["Authorization"]).toBe("Bearer sk_test_123");
      expect(headers["Stripe-Version"]).toBe("2025-08-27.basil");
    }
  });

  test("a failed Stripe request throws without echoing Stripe's response", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ error: { message: "secret detail" } }), { status: 401 }));
    const { stripeClient } = await import("@/lib/api/stripe.server");
    await expect(stripeClient("sk_test_123").subscriptions.list({ customer: "cus_1", status: "active", limit: 1 }))
      .rejects.toThrow("Stripe request failed (401)");
  });
});

describe("subscription status", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.resetModules();
    vi.doUnmock("@/lib/api/http.server");
  });

  const run = async (user: { id: string; email: string; email_confirmed_at: string | null }, stripeFetch: (url: string) => unknown) => {
    const requested: string[] = [];
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_123");
    vi.stubGlobal("fetch", async (url: string) => {
      requested.push(url);
      return new Response(JSON.stringify(stripeFetch(url)), { status: 200 });
    });
    vi.doMock("@/lib/api/http.server", async (original) => ({
      ...(await original<typeof import("@/lib/api/http.server")>()),
      createClient: () => ({ auth: { getUser: async () => ({ data: { user }, error: null }) } }),
    }));
    const { handle } = await import("@/lib/api/checkSubscription.server");
    const response = await handle(new Request("http://localhost/api/check-subscription", {
      method: "POST",
      headers: { Authorization: "Bearer a.b.c" },
    }));
    return { status: response.status, body: await response.json(), requested };
  };

  test("an unconfirmed email is treated as no subscription and never reaches Stripe", async () => {
    const result = await run({ id: "u1", email: "a@example.com", email_confirmed_at: null }, () => ({ data: [{ id: "cus_1" }] }));
    expect(result.status).toBe(200);
    expect(result.body.subscribed).toBe(false);
    // Checkout refuses an unconfirmed address, so no trial is promised.
    expect(result.body.trial_eligible).toBeNull();
    expect(result.requested).toEqual([]);
  });

  const confirmed = { id: "u1", email: "a@example.com", email_confirmed_at: "2026-12-01T00:00:00Z" };

  test("a person with no past plan can get the trial", async () => {
    const result = await run(confirmed, () => ({ data: [] }));
    expect(result.body.subscribed).toBe(false);
    expect(result.body.trial_eligible).toBe(true);
  });

  test("a canceled plan on any customer for the email means no trial, as at checkout", async () => {
    const result = await run(confirmed, (url) => {
      if (url.includes("/customers")) return { data: url.includes("limit=100") ? [{ id: "cus_1" }, { id: "cus_2" }] : [{ id: "cus_1" }] };
      if (url.includes("status=all") && url.includes("cus_2")) return { data: [{ status: "canceled", items: { data: [] } }] };
      return { data: [] };
    });
    expect(result.body.subscribed).toBe(false);
    expect(result.body.trial_eligible).toBe(false);
    expect(result.requested.some((url) => url.includes("status=all") && url.includes("cus_2"))).toBe(true);
  });

  test("a customer record with no plan ever still gets the trial", async () => {
    const result = await run(confirmed, (url) => (url.includes("/customers") ? { data: [{ id: "cus_1" }] } : { data: [] }));
    expect(result.body.trial_eligible).toBe(true);
  });

  test("checkout and the subscription check read past plans through the same list and rule", () => {
    for (const name of ["createCheckout", "checkSubscription"]) {
      expect(handler(name)).toContain("listPastSubscriptions(stripe, email");
      expect(handler(name)).toContain("decideCheckout(");
    }
    expect(read("src/lib/api/pastSubscriptions.server.ts")).toContain('status: "all"');
  });

  test("a trialing annual plan is reported with its amount and trial end", async () => {
    const result = await run({ id: "u1", email: "a@example.com", email_confirmed_at: "2026-12-01T00:00:00Z" }, (url) => {
      if (url.includes("/customers")) return { data: [{ id: "cus_1" }] };
      if (url.includes("status=active")) return { data: [] };
      return { data: [{ status: "trialing", trial_end: 1798761600, items: { data: [{ price: { unit_amount: 9900, recurring: { interval: "year" } } }] } }] };
    });
    expect(result.body).toEqual({
      subscribed: true,
      is_trialing: true,
      interval: "annual",
      amount: 99,
      subscription_end: null,
      trial_end: new Date(1798761600 * 1000).toISOString(),
      trial_eligible: false,
    });
  });
});
