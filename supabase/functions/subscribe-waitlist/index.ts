import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@4.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import React from "npm:react@18.3.1";
import { renderAsync } from "npm:@react-email/components@0.0.22";
import { WaitlistWelcomeEmail } from "./_templates/waitlist-welcome.tsx";
import { logEmail, updateEmailStatus } from "../_shared/emailLogger.ts";
import { buildCors } from "../_shared/cors.ts";
import { checkRateLimit, callerIdentity, tooManyRequests } from "../_shared/rateLimit.ts";
import { createWaitlistConfirmationToken, hashWaitlistConfirmationToken } from "../_shared/waitlistConfirmation.ts";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

// Initialize Supabase client with service role key for database writes
const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface WaitlistRequest {
  email: string;
}

const handler = async (req: Request): Promise<Response> => {
  const corsHeaders = buildCors(req);
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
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

    const { email }: WaitlistRequest = await req.json();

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
    const ipAddress = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
    const userAgent = req.headers.get("user-agent") || "unknown";

    // Existing signups keep their current confirmation link. Only an expired
    // pending row may be replaced, so another visitor cannot invalidate a live
    // link or repeatedly trigger email to its owner. Every existing-address
    // path uses the same generic response to avoid revealing list membership.
    const { data: existingSignup, error: lookupError } = await supabase
      .from("waitlist_signups")
      .select("id, confirmed_at, confirmation_expires_at")
      .eq("email", email)
      .maybeSingle();

    if (lookupError) {
      console.error("Failed to check signup row");
      return new Response(
        JSON.stringify({ error: "Unable to process your request. Please try again later." }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const now = new Date();
    const hasLiveConfirmation = existingSignup?.confirmation_expires_at
      ? new Date(existingSignup.confirmation_expires_at) > now
      : Boolean(existingSignup);
    if (existingSignup?.confirmed_at || hasLiveConfirmation) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "If this address needs confirmation, we'll email a link.",
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (existingSignup) {
      // The expiry predicate prevents a concurrent request from deleting a new
      // live signup after this expired row was observed.
      const { error: cleanupError } = await supabase
        .from("waitlist_signups")
        .delete()
        .eq("id", existingSignup.id)
        .is("confirmed_at", null)
        .lt("confirmation_expires_at", now.toISOString());

      if (cleanupError) {
        console.error("Failed to replace expired pending signup");
        return new Response(
          JSON.stringify({ error: "Unable to process your request. Please try again later." }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
    }

    // New signups, and pending signups whose old link has expired, receive a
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
      // Another request created the address after our lookup. Keep the row that
      // won the race untouched and do not send a duplicate email.
      return new Response(
        JSON.stringify({
          success: true,
          message: "If this address needs confirmation, we'll email a link.",
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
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
    const emailHtml = await renderAsync(
      React.createElement(WaitlistWelcomeEmail, { email, confirmationUrl })
    );

    const emailResponse = await resend.emails.send({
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
      return new Response(
        JSON.stringify({ error: "Unable to send the confirmation email. Please try again later." }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "If this address needs confirmation, we'll email a link.",
        emailId: emailResponse.data?.id
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      }
    );
  } catch (error: any) {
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
};

serve(handler);
