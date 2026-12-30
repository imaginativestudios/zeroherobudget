import { Body, Head, Html, Preview } from "npm:@react-email/components@0.0.22";
import * as React from "npm:react@18.3.1";
import { EmailButton, EmailLayout, emailStyles } from "./email-layout.tsx";
import { FounderSignoff } from "./founder-signoff.tsx";

interface SubscriptionWelcomeEmailProps {
  email: string;
  firstName?: string | null;
  planType: 'monthly' | 'annual';
  planDisplayName: string;
  amount: number;
  isTrialing: boolean;
  // Null when Stripe did not report a trial/period end; the trial line is then
  // omitted rather than rendering a 1970 date.
  trialEndDate: string | null;
  dashboardUrl: string;
  portalUrl: string;
}

export const SubscriptionWelcomeEmail = ({
  email,
  firstName,
  planType,
  planDisplayName,
  amount,
  isTrialing,
  trialEndDate,
  dashboardUrl,
  portalUrl,
}: SubscriptionWelcomeEmailProps) => {
  const formattedTrialEnd = trialEndDate
    ? new Date(trialEndDate).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : null;
  const greetingName = (firstName ?? "").trim();
  const planName = planType === 'annual' ? 'Annual plan' : 'Monthly plan';
  const planAmount = planType === 'annual' ? `$${amount}/year` : `$${amount}/month`;

  return (
    <Html lang="en">
      <Head />
      <Preview>Thank you for subscribing. Here's what happens next.</Preview>
      <Body style={emailStyles.body}>
        <EmailLayout sidePadding={40}>
          <p style={emailStyles.text}>
            {greetingName ? `Hi ${greetingName},` : "Hi there,"}
          </p>
          <p style={emailStyles.text}>
            Thank you so much for subscribing to Zero Hero!
            <br />
            {isTrialing
              ? "Your 7-day free trial has started, and you can now link your bank accounts so your transactions sync on their own."
              : "Your subscription is active, and you can now link your bank accounts so your transactions sync on their own."}
          </p>

          <p style={emailStyles.text}>
            Your plan: {planName}, {planAmount}
            {isTrialing && formattedTrialEnd && (
              <>
                <br />
                Your trial ends {formattedTrialEnd}. You can cancel anytime before then and you won't be charged.
              </>
            )}
            {isTrialing && (
              <>
                <br />
                First charge: {planAmount} after your trial.
              </>
            )}
          </p>

          {/* CTA Button */}
          <EmailButton href={dashboardUrl}>Go to my dashboard</EmailButton>

          <p style={emailStyles.text}>
            If you ever have a question or an idea, reply to this email anytime. It comes straight to me.
          </p>
          <p style={emailStyles.text}>Thank you!</p>
          <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={signoffTable}>
            <tbody>
              <tr>
                <td align="left" style={signoffCell}>
                  <FounderSignoff />
                </td>
              </tr>
            </tbody>
          </table>

          {/* Manage Subscription Link */}
          <p style={manageText}>
            Need to manage your subscription?{" "}
            <a href={portalUrl} style={emailStyles.link}>
              Visit your account settings
            </a>
            .
          </p>
        </EmailLayout>
      </Body>
    </Html>
  );
};

export default SubscriptionWelcomeEmail;

const signoffTable: React.CSSProperties = {
  borderCollapse: "collapse",
};

const signoffCell: React.CSSProperties = {
  padding: "0 0 24px 0",
};

const manageText: React.CSSProperties = { ...emailStyles.small, margin: "0" };
