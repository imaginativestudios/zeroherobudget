// Server handler for POST /api/subscribe-waitlist. Runs only on the server.
import { NO_STORE, createClient, env } from "./http.server";
import { callerIdentity, checkRateLimit, tooManyRequests } from "./rateLimit.server";
import * as React from "react";
import { renderEmail, sendEmail } from "./email.server";
import { logEmail, updateEmailStatus } from "./emailLogger.server";
import { clientIp } from "./clientIp.server";
import { WaitlistWelcomeEmail } from "./emails/waitlist-welcome";
import { createWaitlistConfirmationToken, hashWaitlistConfirmationToken } from "./waitlistConfirmation";

interface WaitlistRequest {
  email: string;
}

export async function handle(req: Request): Promise<Response> {
  const corsHeaders = NO_STORE;
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Service role client for database writes, created per request.
    const supabaseUrl = env("SUPABASE_URL")!;
    const supabase = createClient(supabaseUrl, env("SUPABASE_SERVICE_ROLE_KEY")!);

    // Unauthenticated, unlimited, and it sends mail from our DKIM domain using
    // the same Resend key as account-deletion codes -- an email-bombing
    // amplifier pointed at our sending reputation.
    const verdict = await checkRateLimit(
      { bucket: "subscribe-waitlist", max: 5, windowSeconds: 3600 },
      callerIdentity(req),
    );
    if (!verdict.allowed) {
      return tooManyRequests(verdict, corsHeaders, "Too many signups from this connection. Please try again later.");
    }

    const { email } = (await req.json()) as WaitlistRequest;

    // A bare includes("@") accepted "@" itself, "a@b", and anything with an @
    // anywhere in it. This is still deliberately permissive -- real addresses
    // are stranger than people expect -- but it requires the basic shape.
    const emailPattern = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

    // Validate email format
    if (!email || typeof email !== "string" || email.length > 320 || !emailPattern.test(email)) {
      return new Response(
        JSON.stringify({ error: "Invalid email address" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Get IP address and user agent for tracking
    const ipAddress = clientIp(req) ?? "unknown";
    const userAgent = req.headers.get("user-agent") || "unknown";

    // One response for every accepted request, so the reply never shows whether
    // an address is already on the list.
    const genericResponse = () =>
      new Response(
        JSON.stringify({
          success: true,
          message: "If this address needs confirmation, we'll email a link.",
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );

    // This public handler never removes other people's signups. Pending rows
    // whose link has expired are cleared by the database's own daily job
    // (waitlist-expired-pending-cleanup), which no request can trigger.
    const now = new Date();

    // New signups, and addresses whose expired signup was cleared, receive a
    // single-use, 24-hour confirmation link. Only its digest is stored. The
    // address remains pending until the recipient proves inbox ownership.
    const confirmationToken = createWaitlistConfirmationToken();
    const confirmationTokenHash = await hashWaitlistConfirmationToken(confirmationToken);
    const confirmationExpiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
    const { data: signupData, error: dbError } = await supabase
      .from("waitlist_signups")
      .insert({
        email,
        source: "coming_soon",
        ip_address: ipAddress,
        user_agent: userAgent,
        confirmation_token_hash: confirmationTokenHash,
        confirmation_expires_at: confirmationExpiresAt,
      })
      .select("id")
      .single();

    if (dbError?.code === "23505") {
      // The address already has a confirmed or live pending signup. The unique
      // index rejects the insert, so that row stays untouched, no second email
      // is sent, and the reply is the same as for a new address.
      return genericResponse();
    }

    if (dbError || !signupData?.id) {
      console.error("Failed to save pending signup row");
      return new Response(
        JSON.stringify({ error: "Unable to process your request. Please try again later." }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Log email attempt as pending
    const logId = await logEmail(supabase, {
      recipientEmail: email,
      emailType: 'waitlist_welcome',
      status: 'pending',
      metadata: { source: 'coming_soon', ip_address: ipAddress },
    });

    // The public signup flow must never read or deliver the stored unsubscribe
    // token. Visitors can leave the waitlist by replying to this message.
    const confirmationUrl = `${supabaseUrl}/functions/v1/confirm-waitlist?token=${encodeURIComponent(confirmationToken)}`;
    const emailHtml = await renderEmail(
      React.createElement(WaitlistWelcomeEmail, { email, confirmationUrl })
    );

    const emailResponse = await sendEmail(env("RESEND_API_KEY"), {
      from: "Zero Hero <noreply@notifications.zeroherobudget.com>",
      replyTo: "info@zeroherobudget.com",
      to: [email],
      subject: "Confirm your Zero Hero waitlist signup",
      html: emailHtml,
      text: `Zero Hero Waitlist\n\nConfirm your email address within 24 hours to join the waitlist:\n${confirmationUrl}\n\nIf you did not request this, ignore this email. Your address will not be added to the list.\n\n- The Zero Hero Team`,
    });

    // Update email log based on response
    if (logId) {
      if (emailResponse.error) {
        await updateEmailStatus(supabase, logId, 'failed', {
          errorMessage: emailResponse.error.message,
        });
        console.error("Email send failed:", emailResponse.error);
      } else {
        await updateEmailStatus(supabase, logId, 'sent', {
          resendId: emailResponse.data?.id,
        });
        console.log("Welcome email sent successfully:", emailResponse);
      }
    }

    // Addresses are not added to the mailing audience here: nothing proves the
    // visitor controls this address, so audience sync must happen elsewhere.

    if (emailResponse.error) {
      // A failed delivery must not strand a pending address: removing this new
      // row lets its owner retry without permitting overwrites of live links.
      const { error: cleanupError } = await supabase
        .from("waitlist_signups")
        .delete()
        .eq("id", signupData.id)
        .is("confirmed_at", null);
      if (cleanupError) console.error("Failed to clean up undeliverable pending signup");
      // Same reply as every other path: a delivery failure must not tell a
      // caller that the address was new to the list.
      return genericResponse();
    }

    return genericResponse();
  } catch (error) {
    // Log detailed error server-side only
    console.error("Error in subscribe-waitlist function:", error);
    // Return generic error to client - never expose internal details
    return new Response(
      JSON.stringify({ 
        error: "Unable to process your request. Please try again later."
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
}
