// Server handler for POST /api/create-checkout. Runs only on the server.
import { NO_STORE, createClient, env, isAllowedOrigin } from "./http.server";
import { checkCountry } from "./geo.server";
import {
  CHECKOUT_STYLE_VERSION,
  StripeRequestError,
  stripeClient,
  type CheckoutSessionParams,
} from "./stripe.server";
import { confirmedEmail } from "./verifiedEmail";
import { decideCheckout } from "./checkoutEligibility";
import { listPastSubscriptions } from "./pastSubscriptions.server";

// Inline pricing — defined here so we don't depend on Stripe-side Price IDs.
// Amounts are in cents (USD).
const PRICING = {
  monthly: { amount: 1000, interval: 'month' as const, productName: 'Zero Hero Monthly' },
  annual:  { amount: 9900, interval: 'year'  as const, productName: 'Zero Hero Annual'  },
} as const;

type PricingInterval = keyof typeof PRICING;

// How Stripe's hosted checkout page looks. Stripe fetches the logo itself, so it
// is always the live site's copy: this project's preview answers 401 to anyone
// who is not signed in, so its copy cannot be used.
const CHECKOUT_LOGO_URL = "https://zeroherobudget.com/checkout-logo.png";
const BRAND_TEAL = "#0F756D";
const PLAN_DESCRIPTION = "Link your bank, track your payoff plan and see your debt-free date.";

/** The plain request plus the Zero Hero look, card and Link only, billed as before. */
function styledSession(plain: CheckoutSessionParams): CheckoutSessionParams {
  return {
    ...plain,
    line_items: plain.line_items.map((item) => ({
      ...item,
      price_data: {
        ...item.price_data,
        product_data: { ...item.price_data.product_data, description: PLAN_DESCRIPTION },
      },
    })),
    // Apple Pay comes with card.
    payment_method_types: ["card", "link"],
    // From 2025-09-30.clover new subscriptions default to flexible billing.
    subscription_data: { ...plain.subscription_data, billing_mode: { type: "classic" } },
    branding_settings: {
      background_color: BRAND_TEAL,
      button_color: BRAND_TEAL,
      border_style: "rounded",
      font_family: "montserrat",
      display_name: "Zero Hero",
      logo: { type: "url", url: CHECKOUT_LOGO_URL },
    },
  };
}

export async function handle(req: Request): Promise<Response> {
  const corsHeaders = NO_STORE;
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    env("SUPABASE_URL") ?? "",
    env("SUPABASE_PUBLISHABLE_KEY") ?? ""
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

    // Stripe customers are matched by email, so only a confirmed address may
    // reach an existing customer's checkout or billing portal.
    const email = confirmedEmail(user);
    if (!email) {
      return new Response(
        JSON.stringify({ error: "Please confirm your email address before subscribing.", code: "EMAIL_NOT_CONFIRMED" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 403 }
      );
    }

    // Geo-gate: Zero Hero is currently US-only.
    const geo = await checkCountry(req);
    if (!geo.allowed) {
      return new Response(
        JSON.stringify({ error: "Zero Hero is currently only available in the United States.", code: "GEO_BLOCKED" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 403 }
      );
    }

    const { interval } = (await req.json()) as { interval?: string };
    
    // Validate interval
    if (!interval || !PRICING[interval as PricingInterval]) {
      throw new Error("Invalid subscription interval. Must be 'monthly' or 'annual'");
    }

    const plan = PRICING[interval as PricingInterval];

    const stripe = stripeClient(stripeKey);
    
    // One email can have several Stripe customers, so check them all.
    const { customerId, subscriptions } = await listPastSubscriptions(stripe, email);

    const reqOrigin = req.headers.get("origin");
    const origin = isAllowedOrigin(reqOrigin) ? reqOrigin! : "https://zeroherobudget.com";
    
    const decision = decideCheckout(subscriptions);
    if (decision.kind === "already_subscribed") {
      throw new Error("You already have an active subscription. Please manage it from your account settings.");
    }
    if (decision.kind === "billing_portal") {
      // Send them to fix the payment on the plan they already have.
      const portal = await stripe.billingPortal.sessions.create({
        customer: decision.customerId,
        return_url: `${origin}/pricing`,
      });
      return new Response(JSON.stringify({ url: portal.url }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Create checkout session with inline price_data (no Stripe-side Price ID needed)
    const sessionConfig: CheckoutSessionParams = {
      ...(customerId ? { customer: customerId } : { customer_email: email }),
      line_items: [
        {
          price_data: {
            currency: 'usd',
            unit_amount: plan.amount,
            recurring: { interval: plan.interval },
            product_data: { name: plan.productName },
          },
          quantity: 1,
        },
      ],
      mode: "subscription",
      success_url: `${origin}/checkout-success`,
      cancel_url: `${origin}/pricing?canceled=true`,
      metadata: {
        user_id: user.id,
        interval: interval,
      },
      // The webhook uses user_id to find the right profile.
      subscription_data: { metadata: { user_id: user.id } },
    };
    
    // Only add trial for customers who have never subscribed before
    if (decision.trial) {
      sessionConfig.subscription_data.trial_period_days = 7;
    }
    
    let session: { url: string | null };
    try {
      session = await stripe.checkout.sessions.create(styledSession(sessionConfig), CHECKOUT_STYLE_VERSION);
    } catch (error) {
      // A styling problem must never stop someone from paying: when Stripe
      // rejects the styled request, send the plain one once. Other errors stand.
      if (!(error instanceof StripeRequestError) || error.status !== 400) throw error;
      console.error("Styled checkout was rejected by Stripe; retrying without styling:", error.detail);
      session = await stripe.checkout.sessions.create(sessionConfig);
    }

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error in create-checkout:", error);
    
    // Only expose safe, expected error messages to the client
    const safeErrors = [
      "Invalid subscription interval. Must be 'monthly' or 'annual'",
      "You already have an active subscription. Please manage it from your account settings.",
    ];
    const clientMessage = safeErrors.includes(errorMessage) 
      ? errorMessage 
      : "Unable to create checkout session";
    
    return new Response(JSON.stringify({ error: clientMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
}
