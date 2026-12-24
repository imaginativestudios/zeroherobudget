// Server handler for POST /api/mark-plaid-item-active. Runs only on the server.
import { NO_STORE, bearerToken, createClient, env } from "./http.server";
import { hasBankLinkingAccess } from "./bankAccess.server";

export async function handle(req: Request): Promise<Response> {
  const corsHeaders = NO_STORE;
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json(401, { error: "Unauthorized" });

    const supabaseAuth = createClient(
      env("SUPABASE_URL")!,
      env("SUPABASE_PUBLISHABLE_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: userData, error: userErr } = await supabaseAuth.auth.getUser(bearerToken(authHeader));
    if (userErr || !userData?.user) return json(401, { error: "Unauthorized" });
    if (!(await hasBankLinkingAccess(userData.user.id, userData.user))) {
      return json(402, { error: "subscription_required" });
    }

    const body = await req.json().catch(() => null);
    const itemId = body?.item_id;
    if (typeof itemId !== "string" || !itemId || itemId.length > 100) {
      return json(400, { error: "item_id is required" });
    }

    const supabaseAdmin = createClient(
      env("SUPABASE_URL")!,
      env("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } }
    );

    const { data: item, error: itemErr } = await supabaseAdmin
      .from("plaid_items")
      .select("id, user_id")
      .eq("id", itemId)
      .maybeSingle();
    if (itemErr || !item) return json(404, { error: "Not found" });
    if (item.user_id !== userData.user.id) return json(403, { error: "Forbidden" });

    const { error: updErr } = await supabaseAdmin
      .from("plaid_items")
      .update({ status: "active" })
      .eq("id", item.id);
    if (updErr) {
      console.error("plaid_items update error:", updErr);
      return json(500, { error: "Failed to update bank connection" });
    }

    return json(200, { status: "active" });
  } catch (err) {
    console.error("mark-plaid-item-active error:", err);
    return json(500, { error: "Internal server error" });
  }
}
