import * as React from "npm:react@18.3.1";
import { Body, Head, Html, Preview } from "npm:@react-email/components@0.0.22";
import { EMAIL_COLORS, EmailButton, EmailLayout, emailStyles } from "./email-layout.tsx";

interface SubscriptionCanceledEmailProps {
  email: string;
  planDisplayName: string;
  // Null when Stripe did not report a period end; the date sentence is then
  // replaced with a generic one rather than rendering a 1970 date.
  accessEndDate: string | null;
  pricingUrl: string;
  supportEmail: string;
}

export const SubscriptionCanceledEmail: React.FC<SubscriptionCanceledEmailProps> = ({
  email,
  planDisplayName,
  accessEndDate,
  pricingUrl,
  supportEmail,
}) => {
  const formattedEndDate = accessEndDate
    ? new Date(accessEndDate).toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <Html lang="en">
      <Head />
      <Preview>Your subscription is cancelled. Your data stays put if you come back.</Preview>
      <Body style={emailStyles.body}>
        <EmailLayout>
          <h1 style={emailStyles.heading}>Your subscription is cancelled</h1>
          <p style={emailStyles.text}>
            Thank you for being part of Zero Hero, {email.split("@")[0]}.
          </p>

          <p style={{ ...emailStyles.text, margin: "0 0 24px 0" }}>
            Thank you for trusting us with your <strong>{planDisplayName}</strong>. We hope
            Zero Hero helped you make progress on your debt.
          </p>

          {/* What happens next box */}
          <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={boxTable}>
            <tbody>
              <tr>
                <td align="left" style={infoBox}>
                  <p style={infoBoxTitle}>What happens next</p>
                  <p style={infoBoxItem}>
                    ✓ You'll have full access until{" "}
                    {formattedEndDate ? (
                      <strong>{formattedEndDate}</strong>
                    ) : (
                      <>the end of your current billing period</>
                    )}
                  </p>
                  <p style={infoBoxItem}>
                    ✓ Your account data remains available if you resubscribe
                  </p>
                  <p style={{ ...infoBoxItem, margin: "0" }}>
                    ✓ You can resubscribe anytime to pick up where you left off
                  </p>
                </td>
              </tr>
            </tbody>
          </table>

          {/* Welcome back box */}
          <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={boxTable}>
            <tbody>
              <tr>
                <td align="left" style={welcomeBackBox}>
                  <p style={welcomeBackTitle}>We'd love to have you back</p>
                  <p style={welcomeBackText}>
                    If you want to pick this back up later, your budget, debts and
                    history are all still here.
                  </p>
                </td>
              </tr>
            </tbody>
          </table>

          <EmailButton href={pricingUrl}>Resubscribe</EmailButton>

          {/* Support note */}
          <p style={emailStyles.small}>
            Questions, feedback, or just want to say hi? We're all ears at{" "}
            <a href={`mailto:${supportEmail}`} style={emailStyles.link}>
              {supportEmail}
            </a>
          </p>

          <p style={{ ...emailStyles.small, margin: "0" }}>
            Wishing you all the best,<br />
            <strong>The Zero Hero Team</strong>
          </p>
        </EmailLayout>
      </Body>
    </Html>
  );
};

const boxTable: React.CSSProperties = {
  borderCollapse: "separate",
  margin: "0 0 24px 0",
  width: "100%",
};

const infoBox: React.CSSProperties = {
  backgroundColor: "#f0fdfa",
  border: "1px solid #99f6e4",
  borderRadius: "6px",
  padding: "20px",
};

const infoBoxTitle: React.CSSProperties = {
  ...emailStyles.text,
  color: EMAIL_COLORS.brand,
  fontWeight: 700,
  margin: "0 0 12px 0",
};

const infoBoxItem: React.CSSProperties = {
  ...emailStyles.small,
  color: EMAIL_COLORS.text,
  margin: "0 0 8px 0",
};

const welcomeBackBox: React.CSSProperties = {
  backgroundColor: "#fefce8",
  border: "1px solid #fde047",
  borderRadius: "6px",
  padding: "20px",
};

const welcomeBackTitle: React.CSSProperties = {
  ...emailStyles.text,
  color: "#854d0e",
  fontWeight: 700,
  margin: "0 0 8px 0",
};

const welcomeBackText: React.CSSProperties = {
  ...emailStyles.small,
  color: "#713f12",
  margin: "0",
};

export default SubscriptionCanceledEmail;
