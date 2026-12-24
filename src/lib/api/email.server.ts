// Email rendering and delivery for the app's endpoints. Delivery goes straight
// to Resend's HTTP API with fetch, so nothing here needs a Node-only SDK.
import type { ReactElement } from "react";
import { render } from "@react-email/components";

export function renderEmail(element: ReactElement): Promise<string> {
  return render(element);
}

export interface OutgoingEmail {
  from: string;
  to: string[];
  replyTo: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailResult {
  data: { id: string } | null;
  error: { message: string } | null;
}

/** Same `{ data, error }` result the handlers already read. */
export async function sendEmail(apiKey: string | undefined, email: OutgoingEmail): Promise<EmailResult> {
  if (!apiKey) return { data: null, error: { message: "Email service is not configured" } };
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: email.from,
        to: email.to,
        reply_to: email.replyTo,
        subject: email.subject,
        html: email.html,
        text: email.text,
      }),
    });
    const body = (await response.json().catch(() => null)) as { id?: string; message?: string } | null;
    if (!response.ok || !body?.id) {
      return { data: null, error: { message: body?.message ?? `Email request failed (${response.status})` } };
    }
    return { data: { id: body.id }, error: null };
  } catch (error) {
    return { data: null, error: { message: error instanceof Error ? error.message : "Email request failed" } };
  }
}
