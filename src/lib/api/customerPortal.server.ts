// Server handler for POST /api/customer-portal. Runs only on the server.
import { NO_STORE, createClient, env, isAllowedOrigin } from "./http.server";
import { stripeClient } from "./stripe.server";
import { confirmedEmail } from "./verifiedEmail";

export async function handle(req: Request): Promise<Response> {
  const corsHeaders = NO_STORE;
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const stripeKey = env("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");

    const supabaseClient = createClient(
      env("SUPABASE_URL") ?? "",
      env("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");

    // The Stripe customer is matched by email, so only a confirmed address
    // may open that customer's billing portal.
    const email = confirmedEmail(user);
    if (!email) {
      return new Response(
        JSON.stringify({ error: "Please confirm your email address first.", code: "EMAIL_NOT_CONFIRMED" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 403 }
      );
    }

    const stripe = stripeClient(stripeKey);
    const customers = await stripe.customers.list({ email, limit: 1 });
    
    if (customers.data.length === 0) {
      throw new Error("No Stripe customer found for this user");
    }
    
    const customerId = customers.data[0]!.id;

    const reqOrigin = req.headers.get("origin");
    const origin = isAllowedOrigin(reqOrigin) ? reqOrigin! : "https://zeroherobudget.com";
    
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${origin}/pricing`,
    });

    return new Response(JSON.stringify({ url: portalSession.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error in customer-portal:", error);
    
    // Only expose safe error about missing customer
    const clientMessage = errorMessage === "No Stripe customer found for this user"
      ? errorMessage
      : "Unable to access billing portal";
    
    return new Response(JSON.stringify({ error: clientMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
}
