// Server handler for POST /api/send-signup-welcome. Runs only on the server.
import { NO_STORE, createClient, env } from "./http.server";
import { callerIdentity, checkRateLimit, tooManyRequests } from "./rateLimit.server";
import * as React from "react";
import { renderEmail, sendEmail } from "./email.server";
import { logEmail, updateEmailStatus } from "./emailLogger.server";
import {
  SIGNUP_WELCOME_SUBJECT,
  SignupWelcomeEmail,
  signupWelcomeText,
} from "./emails/signup-welcome";

// Personal welcome email, sent once per account. The caller is identified only
// by their token; the request body is never read.
export async function handle(req: Request): Promise<Response> {
  const corsHeaders = NO_STORE;
  const json = (body: Record<string, unknown>, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Unauthorized" }, 401);
    }

    const supabaseUrl = env("SUPABASE_URL") ?? "";
    const supabaseClient = createClient(supabaseUrl, env("SUPABASE_PUBLISHABLE_KEY") ?? "", {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return json({ error: "Unauthorized" }, 401);
    }

    // The claim below sends once per account, but a failed send releases it so
    // the account can retry. Cap attempts so retries can't spend paid email
    // volume without limit. A real signup makes one call.
    const verdict = await checkRateLimit(
      { bucket: "send-signup-welcome", max: 5, windowSeconds: 3600 },
      callerIdentity(req, user.id),
    );
    if (!verdict.allowed) {
      return tooManyRequests(verdict, corsHeaders, "Too many attempts. Please try again later.");
    }

    // Only confirmed accounts with an address get the email.
    if (!user.email || !user.email_confirmed_at) {
      return json({ sent: false });
    }

    const resendKey = env("RESEND_API_KEY");
    if (!resendKey) {
      // Nothing is claimed, so a later call can still send it.
      console.error("send-signup-welcome: email service is not configured");
      return json({ error: "Unable to send" }, 500);
    }

    const supabaseAdmin = createClient(supabaseUrl, env("SUPABASE_SERVICE_ROLE_KEY") ?? "");

    // Atomic claim: only one caller gets a row back, so the email goes out once.
    const { data: claimed, error: claimError } = await supabaseAdmin
      .from("profiles")
      .update({ welcome_email_sent_at: new Date().toISOString() })
      .eq("id", user.id)
      .is("welcome_email_sent_at", null)
      .select("first_name");

    if (claimError) {
      console.error("send-signup-welcome: claim failed:", claimError.message);
      return json({ error: "Unable to send" }, 500);
    }
    if (!claimed || claimed.length === 0) {
      return json({ sent: false });
    }

    const release = async () => {
      const { error } = await supabaseAdmin
        .from("profiles")
        .update({ welcome_email_sent_at: null })
        .eq("id", user.id);
      if (error) console.error("send-signup-welcome: release failed:", error.message);
    };

    const firstName = (claimed[0]?.["first_name"] ?? null) as string | null;
    const logId = await logEmail(supabaseAdmin, {
      userId: user.id,
      recipientEmail: user.email,
      emailType: "signup_welcome",
      status: "pending",
    });

    try {
      const html = await renderEmail(React.createElement(SignupWelcomeEmail, { firstName }));
      const emailResponse = await sendEmail(resendKey, {
        from: "Gina from Zero Hero <gina@notifications.zeroherobudget.com>",
        to: [user.email],
        replyTo: "info@zeroherobudget.com",
        subject: SIGNUP_WELCOME_SUBJECT,
        html,
        text: signupWelcomeText(firstName),
      });

      if (emailResponse.error) {
        throw new Error(emailResponse.error.message);
      }
      if (logId) {
        await updateEmailStatus(supabaseAdmin, logId, "sent", { resendId: emailResponse.data?.id });
      }
      return json({ sent: true });
    } catch (sendError) {
      const message = sendError instanceof Error ? sendError.message : "Unknown error";
      console.error("send-signup-welcome: send failed:", message);
      if (logId) {
        await updateEmailStatus(supabaseAdmin, logId, "failed", { errorMessage: message });
      }
      await release();
      return json({ error: "Unable to send" }, 500);
    }
  } catch (error) {
    console.error("send-signup-welcome error:", error instanceof Error ? error.message : error);
    return json({ error: "Unable to send" }, 500);
  }
}
