// Server handler for POST /api/geo-check. Runs only on the server.
import { NO_STORE } from "./http.server";
import { checkCountry } from "./geo.server";

export async function handle(req: Request): Promise<Response> {
  const corsHeaders = NO_STORE;
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const result = await checkCountry(req);
  return new Response(JSON.stringify(result), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status: 200,
  });
}
