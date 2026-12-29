// Minimal Stripe REST client. Only the calls the app's endpoints need, sent
// with fetch so nothing here depends on a Node-only SDK.
const STRIPE_API = "https://api.stripe.com/v1";
const STRIPE_VERSION = "2025-08-27.basil";
// Checkout page styling (branding_settings) needs this version. Only the
// request that creates a styled checkout session uses it; nothing newer, since
// payment_method_types leaves session creation in 2026-09-30.endive.
export const CHECKOUT_STYLE_VERSION = "2025-09-30.clover";

/** A Stripe answer that was not OK. Details stay on the server, for logs only. */
export class StripeRequestError extends Error {
  constructor(
    readonly status: number,
    readonly detail: { code?: string; param?: string; reason?: string } = {},
  ) {
    super(`Stripe request failed (${status})`);
    this.name = "StripeRequestError";
  }
}

type Params = object;

/** Stripe's form encoding: nested objects and arrays become bracketed keys. */
export function encodeForm(params: object): URLSearchParams {
  const form = new URLSearchParams();
  const add = (key: string, value: unknown): void => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) value.forEach((item, index) => add(`${key}[${index}]`, item));
    else if (typeof value === "object") {
      for (const [name, inner] of Object.entries(value)) add(`${key}[${name}]`, inner);
    } else form.set(key, String(value));
  };
  for (const [name, value] of Object.entries(params)) add(name, value);
  return form;
}

export interface CheckoutSessionParams {
  customer?: string;
  customer_email?: string;
  line_items: {
    price_data: {
      currency: string;
      unit_amount: number;
      recurring: { interval: "month" | "year" };
      product_data: { name: string; description?: string };
    };
    quantity: number;
  }[];
  mode: "subscription";
  success_url: string;
  cancel_url: string;
  metadata: Record<string, string>;
  subscription_data: {
    metadata: Record<string, string>;
    trial_period_days?: number;
    billing_mode?: { type: "classic" | "flexible" };
  };
  payment_method_types?: ("card" | "link")[];
  branding_settings?: {
    background_color: string;
    button_color: string;
    border_style: "rounded" | "rectangular" | "pill";
    font_family: string;
    display_name: string;
    logo: { type: "url"; url: string };
  };
}

async function stripeRequest<T>(
  key: string,
  method: "GET" | "POST",
  path: string,
  params: Params,
  version: string = STRIPE_VERSION,
): Promise<T> {
  const form = encodeForm(params);
  const url = method === "GET" ? `${STRIPE_API}${path}?${form}` : `${STRIPE_API}${path}`;
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      "Stripe-Version": version,
      ...(method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    ...(method === "POST" ? { body: form.toString() } : {}),
  });
  if (!response.ok) {
    let detail: { code?: string; param?: string; reason?: string } = {};
    try {
      const body = (await response.json()) as { error?: { code?: string; param?: string; message?: string } };
      const { code, param, message } = body.error ?? {};
      detail = { ...(code ? { code } : {}), ...(param ? { param } : {}), ...(message ? { reason: message } : {}) };
    } catch {
      // No readable body; the status is enough.
    }
    throw new StripeRequestError(response.status, detail);
  }
  return (await response.json()) as T;
}

export interface StripeSubscription {
  status: string;
  current_period_end?: number | null;
  trial_end?: number | null;
  items: { data: { price?: { unit_amount?: number | null; recurring?: { interval?: string } | null } }[] };
}

export function stripeClient(key: string) {
  return {
    checkout: {
      sessions: {
        /** `version` is for the styled checkout page only; leave it out for the pinned version. */
        create: (params: CheckoutSessionParams, version?: typeof CHECKOUT_STYLE_VERSION) =>
          stripeRequest<{ url: string | null }>(key, "POST", "/checkout/sessions", params, version),
      },
    },
    customers: {
      list: (params: { email: string; limit: number }) =>
        stripeRequest<{ data: { id: string }[] }>(key, "GET", "/customers", params),
    },
    subscriptions: {
      list: (params: { customer: string; status: string; limit: number }) =>
        stripeRequest<{ data: StripeSubscription[] }>(key, "GET", "/subscriptions", params),
    },
    billingPortal: {
      sessions: {
        create: (params: { customer: string; return_url: string }) =>
          stripeRequest<{ url: string }>(key, "POST", "/billing_portal/sessions", params),
      },
    },
  };
}
