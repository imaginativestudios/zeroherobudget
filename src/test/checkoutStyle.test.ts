import { afterEach, describe, expect, test, vi } from "vitest";
import { existsSync } from "node:fs";

type Call = { url: string; method: string; version: string; body: URLSearchParams };

const user = { id: "u1", email: "a@example.com", email_confirmed_at: "2026-12-01T00:00:00Z" };

/** Runs the checkout handler against a stand-in Stripe; nothing leaves the test. */
async function checkout(options: {
  interval?: "monthly" | "annual";
  origin?: string;
  pastStatuses?: string[];
  sessionAnswers?: number[];
} = {}) {
  const calls: Call[] = [];
  const answers = [...(options.sessionAnswers ?? [200])];
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_123");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const headers = init.headers as Record<string, string>;
    calls.push({
      url,
      method: init.method ?? "GET",
      version: headers["Stripe-Version"] ?? "",
      body: new URLSearchParams(typeof init.body === "string" ? init.body : ""),
    });
    if (url.endsWith("/checkout/sessions")) {
      const status = answers.shift() ?? 200;
      return status === 200
        ? new Response(JSON.stringify({ url: "https://pay.example/session" }), { status })
        : new Response(JSON.stringify({ error: { code: "parameter_invalid", param: "branding_settings[logo][url]", message: "bad" } }), { status });
    }
    if (url.includes("/customers")) {
      return new Response(JSON.stringify({ data: options.pastStatuses ? [{ id: "cus_1" }] : [] }), { status: 200 });
    }
    if (url.includes("/subscriptions")) {
      return new Response(JSON.stringify({ data: (options.pastStatuses ?? []).map((status) => ({ status, items: { data: [] } })) }), { status: 200 });
    }
    return new Response("{}", { status: 200 });
  });
  vi.doMock("@/lib/api/http.server", async (original) => ({
    ...(await original<typeof import("@/lib/api/http.server")>()),
    createClient: () => ({ auth: { getUser: async () => ({ data: { user }, error: null }) } }),
  }));
  const { handle } = await import("@/lib/api/createCheckout.server");
  const response = await handle(
    new Request("http://localhost/api/create-checkout", {
      method: "POST",
      headers: {
        Authorization: "Bearer a.b.c",
        "Content-Type": "application/json",
        "cf-connecting-ip": "8.8.8.8",
        "cf-ipcountry": "US",
        ...(options.origin ? { origin: options.origin } : {}),
      },
      body: JSON.stringify({ interval: options.interval ?? "monthly" }),
    }),
  );
  return {
    status: response.status,
    body: (await response.json()) as { url?: string; error?: string },
    calls,
    sessions: calls.filter((call) => call.url.endsWith("/checkout/sessions")),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetModules();
  vi.doUnmock("@/lib/api/http.server");
});

const DESCRIPTION = "Link your bank, track your payoff plan and see your debt-free date.";
const NAME = "line_items[0][price_data][product_data][name]";

describe("styled checkout page", () => {
  test("the session request carries the version, branding, description, payment choices and classic billing", async () => {
    for (const [interval, amount, name, every] of [
      ["monthly", "1000", "Zero Hero Monthly", "month"],
      ["annual", "9900", "Zero Hero Annual", "year"],
    ] as const) {
      const { status, body, sessions } = await checkout({ interval });
      expect(status).toBe(200);
      expect(body.url).toBe("https://pay.example/session");
      expect(sessions).toHaveLength(1);
      const session = sessions[0]!;
      expect(session.version).toBe("2025-09-30.clover");
      const sent = Object.fromEntries(session.body);
      expect(sent).toMatchObject({
        "branding_settings[background_color]": "#0F756D",
        "branding_settings[button_color]": "#0F756D",
        "branding_settings[border_style]": "rounded",
        "branding_settings[font_family]": "montserrat",
        "branding_settings[display_name]": "Zero Hero",
        "branding_settings[logo][type]": "url",
        "branding_settings[logo][url]": "https://zeroherobudget.com/checkout-logo.png",
        "line_items[0][price_data][product_data][description]": DESCRIPTION,
        "payment_method_types[0]": "card",
        "payment_method_types[1]": "link",
        "subscription_data[billing_mode][type]": "classic",
        // Unchanged parts of the request.
        [NAME]: name,
        "line_items[0][price_data][unit_amount]": amount,
        "line_items[0][price_data][currency]": "usd",
        "line_items[0][price_data][recurring][interval]": every,
        "line_items[0][quantity]": "1",
        mode: "subscription",
        customer_email: "a@example.com",
        success_url: "https://zeroherobudget.com/checkout-success",
        cancel_url: "https://zeroherobudget.com/pricing?canceled=true",
        "metadata[user_id]": "u1",
        "metadata[interval]": interval,
        "subscription_data[metadata][user_id]": "u1",
      });
      expect(Object.keys(sent).filter((key) => key.startsWith("payment_method_types"))).toHaveLength(2);
      vi.resetModules();
    }
  });

  test("the logo file is in the site's public folder under the name sent to Stripe", () => {
    expect(existsSync("public/checkout-logo.png")).toBe(true);
  });

  test("the logo always uses the live site's address, whatever page the request came from", async () => {
    for (const origin of [
      "https://id-preview--33f67e62-8c56-4bb1-b4f8-e1c8a3c81742.lovable.app",
      "https://zeroherobudget.lovable.app",
      "https://evil.example",
    ]) {
      const { sessions } = await checkout({ origin });
      expect(sessions[0]!.body.get("branding_settings[logo][url]"), origin).toBe("https://zeroherobudget.com/checkout-logo.png");
      vi.resetModules();
    }
  });

  test("every other Stripe call still sends 2025-08-27.basil", async () => {
    const { calls } = await checkout({ pastStatuses: ["canceled"] });
    const others = calls.filter((call) => !call.url.endsWith("/checkout/sessions"));
    expect(others.some((call) => call.url.includes("/customers"))).toBe(true);
    expect(others.some((call) => call.url.includes("/subscriptions"))).toBe(true);
    for (const call of others) expect(call.version, call.url).toBe("2025-08-27.basil");

    vi.resetModules();
    const portal = await checkout({ pastStatuses: ["past_due"] });
    expect(portal.sessions).toHaveLength(0);
    const portalCall = portal.calls.find((call) => call.url.endsWith("/billing_portal/sessions"));
    expect(portalCall?.version).toBe("2025-08-27.basil");
    for (const call of portal.calls) expect(call.version, call.url).toBe("2025-08-27.basil");
  });

  test("a first-time customer still gets the 7-day trial", async () => {
    const { sessions } = await checkout();
    expect(sessions[0]!.body.get("subscription_data[trial_period_days]")).toBe("7");
  });

  test("a past subscriber still gets no trial and reuses their customer record", async () => {
    const { sessions } = await checkout({ pastStatuses: ["canceled"] });
    const sent = sessions[0]!.body;
    expect(sent.has("subscription_data[trial_period_days]")).toBe(false);
    expect(sent.get("customer")).toBe("cus_1");
    expect(sent.has("customer_email")).toBe(false);
  });

  test("a current subscriber is still refused before any session is created", async () => {
    const { status, sessions } = await checkout({ pastStatuses: ["active"] });
    expect(status).toBe(500);
    expect(sessions).toHaveLength(0);
  });
});

describe("safety net", () => {
  test("a 400 to the styled request is retried once as today's plain request", async () => {
    const { status, body, sessions } = await checkout({ sessionAnswers: [400, 200] });
    expect(status).toBe(200);
    expect(body.url).toBe("https://pay.example/session");
    expect(sessions).toHaveLength(2);
    expect(sessions[0]!.version).toBe("2025-09-30.clover");
    const plain = sessions[1]!;
    expect(plain.version).toBe("2025-08-27.basil");
    const keys = [...plain.body.keys()];
    expect(keys.filter((key) => /branding_settings|payment_method_types|billing_mode|description/.test(key))).toEqual([]);
    expect(Object.fromEntries(plain.body)).toEqual({
      customer_email: "a@example.com",
      "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][unit_amount]": "1000",
      "line_items[0][price_data][recurring][interval]": "month",
      [NAME]: "Zero Hero Monthly",
      "line_items[0][quantity]": "1",
      mode: "subscription",
      success_url: "https://zeroherobudget.com/checkout-success",
      cancel_url: "https://zeroherobudget.com/pricing?canceled=true",
      "metadata[user_id]": "u1",
      "metadata[interval]": "monthly",
      "subscription_data[metadata][user_id]": "u1",
      "subscription_data[trial_period_days]": "7",
    });
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  test("the plain retry happens only once, even when it also gets a 400", async () => {
    const { status, body, sessions } = await checkout({ sessionAnswers: [400, 400, 200] });
    expect(status).toBe(500);
    expect(body.error).toBe("Unable to create checkout session");
    expect(sessions).toHaveLength(2);
  });

  test("no retry on any other error", async () => {
    for (const code of [401, 402, 403, 404, 409, 429, 500, 503]) {
      const { status, body, sessions } = await checkout({ sessionAnswers: [code, 200] });
      expect(status, String(code)).toBe(500);
      expect(body.error).toBe("Unable to create checkout session");
      expect(sessions, String(code)).toHaveLength(1);
      vi.resetModules();
    }
  });

  test("Stripe's reason for a failure is never sent to the visitor", async () => {
    const { body } = await checkout({ sessionAnswers: [400, 400] });
    expect(JSON.stringify(body)).not.toContain("branding_settings");
    expect(JSON.stringify(body)).not.toContain("parameter_invalid");
  });
});
