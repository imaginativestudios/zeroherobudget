// Every subscription an email has ever had, across all of its Stripe customers.
// Checkout and the subscription check both read it, so they decide trial
// eligibility from the same list.
import type { stripeClient } from "./stripe.server";
import type { PastSubscription } from "./checkoutEligibility";

type Stripe = ReturnType<typeof stripeClient>;

export async function listPastSubscriptions(
  stripe: Stripe,
  email: string,
): Promise<{ customerId: string | undefined; subscriptions: PastSubscription[] }> {
  // One email can have several Stripe customers, so check them all.
  const customers = await stripe.customers.list({ email, limit: 100 });
  const subscriptions: PastSubscription[] = [];
  for (const customer of customers.data) {
    // "all" includes canceled plans, which Stripe leaves out by default.
    const list = await stripe.subscriptions.list({ customer: customer.id, status: "all", limit: 100 });
    for (const { status } of list.data) subscriptions.push({ status, customerId: customer.id });
  }
  return { customerId: customers.data[0]?.id, subscriptions };
}
