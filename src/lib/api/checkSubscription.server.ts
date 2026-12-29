// Server handler for POST /api/check-subscription. Runs only on the server.
import { NO_STORE, createClient, env } from "./http.server";
import { stripeClient } from "./stripe.server";
import { confirmedEmail } from "./verifiedEmail";
import { decideCheckout, type PastSubscription } from "./checkoutEligibility";
import { listPastSubscriptions } from "./pastSubscriptions.server";

export async function handle(req: Request): Promise<Response> {
  const corsHeaders = NO_STORE;
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    env("SUPABASE_URL") ?? "",
    env("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    const stripeKey = env("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");

    // The Stripe customer is matched by email, so an address the account owner
    // has not confirmed is treated as having no subscription at all.
    const email = confirmedEmail(user);
    const stripe = stripeClient(stripeKey);
    const customers = email
      ? await stripe.customers.list({ email, limit: 1 })
      : { data: [] };

    // Whether checkout would give this person the 7-day trial: the same list
    // and the same rule checkout uses, so the pages and checkout agree.
    const canStartTrial = (subscriptions: PastSubscription[]) => {
      const decision = decideCheckout(subscriptions);
      return decision.kind === "checkout" && decision.trial;
    };
    const notSubscribed = (trialEligible: boolean | null) =>
      new Response(JSON.stringify({
        subscribed: false,
        is_trialing: false,
        interval: null,
        amount: null,
        subscription_end: null,
        trial_end: null,
        trial_eligible: trialEligible,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });

    if (customers.data.length === 0) {
      // An unconfirmed address cannot check out, so its trial is unknown.
      return notSubscribed(email ? canStartTrial([]) : null);
    }

    const customerId = customers.data[0]!.id;

    // Check for active subscriptions first
    const activeSubscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: "active",
      limit: 1,
    });

    // Also check for trialing subscriptions
    const trialingSubscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: "trialing",
      limit: 1,
    });

    // Prefer active over trialing
    const subscription = activeSubscriptions.data[0] || trialingSubscriptions.data[0];

    if (!subscription) {
      const past = await listPastSubscriptions(stripe, email!);
      return notSubscribed(canStartTrial(past.subscriptions));
    }

    const isTrialing = subscription.status === "trialing";
    const priceItem = subscription.items.data[0]?.price;
    const amountCents = priceItem?.unit_amount ?? 500;
    const recurringInterval = priceItem?.recurring?.interval;
    
    // Determine if monthly or annual based on price recurring interval
    const interval = recurringInterval === 'year' ? 'annual' : 'monthly';
    
    // Safely handle date conversions
    let subscriptionEnd: string | null = null;
    if (subscription.current_period_end && typeof subscription.current_period_end === 'number') {
      subscriptionEnd = new Date(subscription.current_period_end * 1000).toISOString();
    }
    
    let trialEnd: string | null = null;
    if (subscription.trial_end && typeof subscription.trial_end === 'number') {
      trialEnd = new Date(subscription.trial_end * 1000).toISOString();
    }

    return new Response(JSON.stringify({
      subscribed: true,
      is_trialing: isTrialing,
      interval: interval,
      amount: amountCents / 100,
      subscription_end: subscriptionEnd,
      trial_end: trialEnd,
      trial_eligible: false,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Error in check-subscription:", error);
    return new Response(JSON.stringify({ error: "Unable to check subscription status" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
}
