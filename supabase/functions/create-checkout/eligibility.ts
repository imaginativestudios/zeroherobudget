// Decides what a customer may do at checkout from every subscription they have
// ever had. Callers must list with status "all": Stripe leaves out canceled
// subscriptions by default.

export interface PastSubscription {
  status: string;
  customerId: string;
}

export type CheckoutDecision =
  | { kind: "already_subscribed" }
  | { kind: "billing_portal"; customerId: string }
  | { kind: "checkout"; trial: boolean };

const CURRENT = ["active", "trialing"];
// The plan still exists and needs a payment fix, not a second plan.
const NEEDS_ATTENTION = ["past_due", "unpaid", "paused"];

export function decideCheckout(subscriptions: PastSubscription[]): CheckoutDecision {
  if (subscriptions.some((s) => CURRENT.includes(s.status))) {
    return { kind: "already_subscribed" };
  }
  const unresolved = subscriptions.find((s) => NEEDS_ATTENTION.includes(s.status));
  if (unresolved) return { kind: "billing_portal", customerId: unresolved.customerId };
  return { kind: "checkout", trial: subscriptions.length === 0 };
}
