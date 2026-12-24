// Minimal Stripe REST client. Only the calls the app's endpoints need, sent
// with fetch so nothing here depends on a Node-only SDK.
const STRIPE_API = "https://api.stripe.com/v1";
const STRIPE_VERSION = "2025-08-27.basil";

type Params = Record<string, string | number | undefined>;

async function stripeRequest<T>(key: string, method: "GET" | "POST", path: string, params: Params): Promise<T> {
  const form = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined) form.set(name, String(value));
  }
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
