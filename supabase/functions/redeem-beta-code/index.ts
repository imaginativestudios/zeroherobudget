import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { buildCors } from "../_shared/cors.ts";
import { checkRateLimit, callerIdentity, tooManyRequests } from "../_shared/rateLimit.ts";

serve(async (req) => {
  const corsHeaders = buildCors(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const raw = typeof body?.code === "string" ? body.code : "";
    const code = raw.trim().toUpperCase();

    if (!code || code.length < 3 || code.length > 64 || !/^[A-Z0-9_-]+$/.test(code)) {
      return new Response(JSON.stringify({ valid: false, error: "Invalid code format" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Unauthenticated and previously unlimited: 25 of 25 concurrent attempts
    // returned 200 in testing, so a leaked code could be redeemed by everyone
    // who had it, and the code space could be walked at will.
    const verdict = await checkRateLimit(
      { bucket: "redeem-beta-code", max: 10, windowSeconds: 3600 },
      callerIdentity(req),
    );
    if (!verdict.allowed) {
      return tooManyRequests(verdict, corsHeaders, "Too many attempts. Please try again later.");
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: invite, error } = await admin
      .from("beta_invite_codes")
      .select("id, max_uses, used_count, expires_at, active")
      .eq("code", code)
      .maybeSingle();

    if (error || !invite || !invite.active) {
      return new Response(JSON.stringify({ valid: false, error: "Invalid or expired code" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
      return new Response(JSON.stringify({ valid: false, error: "This code has expired" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (invite.max_uses != null && invite.used_count >= invite.max_uses) {
      return new Response(JSON.stringify({ valid: false, error: "This code has reached its limit" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("Authorization");
    let userId: string | null = null;
    if (authHeader?.startsWith("Bearer ")) {
      const userClient = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: authHeader } } },
      );
      const { data: userData } = await userClient.auth.getUser();
      userId = userData?.user?.id ?? null;
    }

    // Signed-out visitors may validate a code for device-only beta access, but
    // only an authenticated account can permanently consume one of its uses.
    if (!userId) {
      return new Response(
        JSON.stringify({ valid: true, userGranted: false }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Administrators can issue invitations, but cannot award paid access to
    // their own account by creating and redeeming one themselves.
    const { data: adminRole, error: roleError } = await admin
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) {
      return new Response(JSON.stringify({ valid: false, error: "Something went wrong" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (adminRole) {
      return new Response(JSON.stringify({ valid: false, error: "Administrators cannot redeem beta invitations" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Atomically claim one account-bound use; concurrent requests cannot all
    // pass the limit.
    const { data: claimed, error: claimErr } = await admin.rpc("claim_beta_invite_use", { p_invite_id: invite.id });
    if (claimErr || claimed !== true) {
      return new Response(JSON.stringify({ valid: false, error: "This code has reached its limit" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error: updateErr } = await admin
      .from("profiles")
      .update({ beta_access: true })
      .eq("id", userId);

    return new Response(
      JSON.stringify({ valid: true, userGranted: !updateErr }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (_err) {
    return new Response(JSON.stringify({ valid: false, error: "Something went wrong" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
