// Server handler for POST /api/create-link-token. Runs only on the server.
import { NO_STORE, bearerToken, createClient, env, plaidBase } from "./http.server";
import { hasBankLinkingAccess } from "./bankAccess.server";

export async function handle(req: Request): Promise<Response> {
  const PLAID_BASE = plaidBase();
  const corsHeaders = NO_STORE;
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authenticate the user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      env("SUPABASE_URL")!,
      env("SUPABASE_PUBLISHABLE_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: userData, error: userError } = await supabase.auth.getUser(bearerToken(authHeader));
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = userData.user.id;

    const clientId = env("PLAID_CLIENT_ID");
    const secret = env("PLAID_SECRET");
    if (!clientId || !secret) {
      console.error("Missing PLAID_CLIENT_ID or PLAID_SECRET");
      return new Response(JSON.stringify({ error: "Plaid not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Optional body: { item_id } switches to Plaid update mode (reconnect)
    let itemId: string | null = null;
    try {
      const raw = await req.text();
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.item_id != null) {
          if (typeof parsed.item_id !== "string" || parsed.item_id.length > 100) {
            return new Response(JSON.stringify({ error: "Invalid item_id" }), {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          itemId = parsed.item_id;
        }
      }
    } catch {
      return new Response(JSON.stringify({ error: "Invalid request body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // New links and reconnections both require an active/trialing subscription
    // (or beta access); update mode must never bypass the entitlement check.
    const allowed = await hasBankLinkingAccess(userId, userData.user);
    if (!allowed) {
      return new Response(JSON.stringify({ error: "subscription_required" }), {
        status: 402,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const linkBody: Record<string, unknown> = {
      client_id: clientId,
      secret,
      user: { client_user_id: userId },
      client_name: "Zero Hero Budget",
      country_codes: ["US"],
      language: "en",
    };

    if (itemId) {
      const supabaseAdmin = createClient(
        env("SUPABASE_URL")!,
        env("SUPABASE_SERVICE_ROLE_KEY")!,
        { auth: { persistSession: false } }
      );
      const { data: item, error: itemErr } = await supabaseAdmin
        .from("plaid_items")
        .select("user_id, access_token")
        .eq("id", itemId)
        .maybeSingle();
      if (itemErr || !item) {
        return new Response(JSON.stringify({ error: "Not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (item.user_id !== userId) {
        return new Response(JSON.stringify({ error: "Forbidden" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      linkBody["access_token"] = item.access_token;
    } else {
      linkBody["products"] = ["transactions"];
    }

    const redirectUri = env("PLAID_REDIRECT_URI");
    if (redirectUri) linkBody["redirect_uri"] = redirectUri;

    const plaidRes = await fetch(`${PLAID_BASE}/link/token/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(linkBody),
    });

    const plaidData = await plaidRes.json();

    if (!plaidRes.ok) {
      console.error("Plaid error:", JSON.stringify(plaidData));
      return new Response(JSON.stringify({ error: "Failed to create link token" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ link_token: plaidData.link_token }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("create-link-token error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}
