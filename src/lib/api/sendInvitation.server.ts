// Server handler for POST /api/send-invitation. Runs only on the server.
import { NO_STORE, createClient, env } from "./http.server";

export async function handle(req: Request): Promise<Response> {
  const corsHeaders = NO_STORE;
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      console.error("Missing or invalid authorization header");
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Initialize Supabase client with user's auth
    const supabase = createClient(
      env("SUPABASE_URL")!,
      env("SUPABASE_PUBLISHABLE_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    // Verify the user's token and get claims
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getUser(token);
    
    if (claimsError || !claimsData?.user) {
      console.error("Invalid token:", claimsError?.message);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const userId = claimsData.user.id;

    // Household sharing is coming soon. Until invitations are gated behind an
    // owner check, a per-user send limit and recipient consent, this function
    // does not send mail to caller-chosen addresses.
    // The sending code was removed with the move into the app; restore it from
    // version history together with those gates.
    void userId;
    return new Response(
      JSON.stringify({ error: "Household sharing is coming soon" }),
      { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error) {
    console.error("Error in send-invitation function:", error);
    return new Response(
      JSON.stringify({ error: "An error occurred" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
}
