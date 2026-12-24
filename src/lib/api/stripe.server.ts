// Minimal Stripe REST client. Only the calls the app's endpoints need, sent
// with fetch so nothing here depends on a Node-only SDK.
const STRIPE_API = "https://api.stripe.com/v1";
const STRIPE_VERSION = "2025-08-27.basil";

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
      product_data: { name: string };
    };
    quantity: number;
  }[];
  mode: "subscription";
  success_url: string;
  cancel_url: string;
  metadata: Record<string, string>;
  subscription_data: { metadata: Record<string, string>; trial_period_days?: number };
}

async function stripeRequest<T>(key: string, method: "GET" | "POST", path: string, params: Params): Promise<T> {
  const form = encodeForm(params);
  const url = method === "GET" ? `${STRIPE_API}${path}?${form}` : `${STRIPE_API}${path}`;
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      "Stripe-Version": STRIPE_VERSION,
      ...(method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    ...(method === "POST" ? { body: form.toString() } : {}),
  });
  if (!response.ok) {
    throw new Error(`Stripe request failed (${response.status})`);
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
        create: (params: CheckoutSessionParams) =>
          stripeRequest<{ url: string | null }>(key, "POST", "/checkout/sessions", params),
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
