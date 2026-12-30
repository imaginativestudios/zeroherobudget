import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "npm:@react-email/components@0.0.22";
import * as React from "npm:react@18.3.1";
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
    <Html>
      <Head />
      <Preview>Thank you for subscribing. Here's what happens next.</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Header */}
          <Section style={header}>
            <Heading style={headerTitle}>Zero Hero</Heading>
          </Section>

          {/* Content */}
          <Section style={content}>
            <Text style={paragraph}>
              {greetingName ? `Hi ${greetingName},` : "Hi there,"}
            </Text>
            <Text style={paragraph}>
              Thank you so much for subscribing to Zero Hero!
              <br />
              {isTrialing
                ? "Your 7-day free trial has started, and you can now link your bank accounts so your transactions sync on their own."
                : "Your subscription is active, and you can now link your bank accounts so your transactions sync on their own."}
            </Text>

            <Text style={paragraph}>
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
            </Text>

            {/* CTA Button */}
            <Section style={buttonContainer}>
              <Link href={dashboardUrl} style={button}>
                Go to my dashboard
              </Link>
            </Section>

            <Text style={paragraph}>
              If you ever have a question or an idea, reply to this email anytime. It comes straight to me.
            </Text>
            <Text style={paragraph}>Thank you!</Text>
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
            <Text style={manageText}>
              Need to manage your subscription?{" "}
              <Link href={portalUrl} style={manageLink}>
                Visit your account settings
              </Link>
              .
            </Text>
          </Section>

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerText}>
              © {new Date().getFullYear()} Zero Hero.
            </Text>
            <Text style={footerTagline}>
              From balances due to a more balanced you.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
};

export default SubscriptionWelcomeEmail;

// Styles
const main: React.CSSProperties = {
  backgroundColor: "#f6f9fc",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Ubuntu, sans-serif',
};

const container: React.CSSProperties = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  marginBottom: "64px",
  maxWidth: "600px",
};

const header: React.CSSProperties = {
  backgroundColor: "#0D7377",
  padding: "24px",
  textAlign: "center" as const,
};

const headerTitle: React.CSSProperties = {
  color: "#ffffff",
  fontSize: "28px",
  fontWeight: "700",
  margin: "0",
  letterSpacing: "0.5px",
};

const content: React.CSSProperties = {
  padding: "40px 32px",
  textAlign: "left" as const,
};

const paragraph: React.CSSProperties = {
  color: "#1a202c",
  fontSize: "16px",
  lineHeight: "24px",
  margin: "0 0 16px 0",
};

const buttonContainer: React.CSSProperties = {
  margin: "0 0 24px 0",
};

const button: React.CSSProperties = {
  backgroundColor: "#0D7377",
  borderRadius: "6px",
  color: "#ffffff",
  display: "inline-block",
  fontSize: "16px",
  fontWeight: "600",
  padding: "14px 32px",
  textDecoration: "none",
};

const signoffTable: React.CSSProperties = {
  borderCollapse: "collapse",
};

const signoffCell: React.CSSProperties = {
  padding: "0 0 24px 0",
};

const manageText: React.CSSProperties = {
  color: "#718096",
  fontSize: "14px",
  margin: "0",
};

const manageLink: React.CSSProperties = {
  color: "#0D7377",
  textDecoration: "underline",
};

const footer: React.CSSProperties = {
  backgroundColor: "#f8fafc",
  padding: "24px",
  textAlign: "center" as const,
};

const footerText: React.CSSProperties = {
  color: "#718096",
  fontSize: "12px",
  margin: "0 0 4px 0",
};

const footerTagline: React.CSSProperties = {
  color: "#a0aec0",
  fontSize: "12px",
  margin: "0",
};
