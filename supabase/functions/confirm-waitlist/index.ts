import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCors } from "../_shared/cors.ts";
import {
  hashWaitlistConfirmationToken,
  isWaitlistConfirmationToken,
} from "../_shared/waitlistConfirmation.ts";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

function renderPage(title: string, message: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} - Zero Hero</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; background: #f6f9fc; color: #1f2937; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    main { width: 100%; max-width: 480px; padding: 48px 32px; border-radius: 16px; background: #ffffff; text-align: center; box-shadow: 0 12px 36px rgba(13, 115, 119, 0.12); }
    h1 { margin: 0 0 16px; color: #0d7377; font-size: 26px; }
    p { margin: 0; color: #4b5563; font-size: 16px; line-height: 1.6; }
    footer { margin-top: 32px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 13px; }
  </style>
</head>
<body>
  <main>
    <h1>${title}</h1>
    <p>${message}</p>
    <footer>Zero Hero. From balances due to a more balanced you.</footer>
  </main>
</body>
</html>`;
}

serve(async (req) => {
  const corsHeaders = buildCors(req);
  const headers = {
    ...corsHeaders,
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
  };

  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "GET") {
    return new Response(renderPage("Invalid request", "Please use the confirmation link from your email."), {
      status: 405,
      headers,
    });
  }

  try {
    const token = new URL(req.url).searchParams.get("token") || "";
    if (!isWaitlistConfirmationToken(token)) {
      return new Response(renderPage("Link not valid", "This confirmation link is invalid or has expired. Please sign up again for a new link."), {
        status: 400,
        headers,
      });
    }

    const tokenHash = await hashWaitlistConfirmationToken(token);
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("waitlist_signups")
      .update({
        confirmed_at: now,
        confirmation_token_hash: null,
        confirmation_expires_at: null,
      })
      .eq("confirmation_token_hash", tokenHash)
      .gt("confirmation_expires_at", now)
      .is("confirmed_at", null)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Waitlist confirmation update failed");
      return new Response(renderPage("Unable to confirm", "Please try again later or sign up again for a new link."), {
        status: 500,
        headers,
      });
    }

    if (!data?.id) {
      // Holding the link proves this is the visitor's own signup. If it has
      // expired, clear it now so signing up again sends a fresh link right
      // away instead of waiting for the daily clean-up.
      const { error: expiredError } = await supabase
        .from("waitlist_signups")
        .delete()
        .eq("confirmation_token_hash", tokenHash)
        .is("confirmed_at", null)
        .lte("confirmation_expires_at", now);
      if (expiredError) console.error("Failed to clear expired waitlist signup");

      return new Response(renderPage("Link not valid", "This confirmation link is invalid, expired, or already used. Please sign up again for a new link."), {
        status: 400,
        headers,
      });
    }

    return new Response(renderPage("You're on the list", "Your email is confirmed. We'll let you know when Zero Hero is ready for you."), {
      status: 200,
      headers,
    });
  } catch {
    console.error("Waitlist confirmation request failed");
    return new Response(renderPage("Unable to confirm", "Please try again later or sign up again for a new link."), {
      status: 500,
      headers,
    });
  }
});
