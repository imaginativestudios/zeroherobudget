import { Body, Head, Html, Preview } from "npm:@react-email/components@0.0.22";
import * as React from "npm:react@18.3.1";
import { EMAIL_COLORS, EmailButton, EmailLayout, emailStyles } from "./email-layout.tsx";

interface PaymentFailedEmailProps {
  email: string;
  planDisplayName: string;
  planType: 'monthly' | 'annual';
  amount: number;
  nextRetryDate?: string;
  portalUrl: string;
  supportEmail: string;
}

export const PaymentFailedEmail = ({
  email,
  planDisplayName,
  planType,
  amount,
  nextRetryDate,
  portalUrl,
  supportEmail,
}: PaymentFailedEmailProps) => {
  const formattedRetryDate = nextRetryDate
    ? new Date(nextRetryDate).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
      })
    : null;

  return (
    <Html lang="en">
      <Head />
      <Preview>Action needed: We couldn't process your Zero Hero payment</Preview>
      <Body style={emailStyles.body}>
        <EmailLayout>
          <h1 style={emailStyles.dangerHeading}>We Couldn't Process Your Payment</h1>
          <p style={{ ...emailStyles.text, margin: "0 0 24px 0" }}>
            Hi there, we tried to charge your payment method for your {planDisplayName} ({planType === 'annual' ? `$${amount}/year` : `$${amount}/month`}), but the payment didn't go through.
          </p>

          {/* What happened box */}
          <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={boxTable}>
            <tbody>
              <tr>
                <td align="left" style={alertBox}>
                  <p style={alertTitle}>Why did this happen?</p>
                  <p style={alertText}>This can occur for a few common reasons:</p>
                  <p style={alertItem}>• Your card may have expired</p>
                  <p style={alertItem}>• Insufficient funds in the account</p>
                  <p style={alertItem}>• Your bank flagged it as unusual activity</p>
                  <p style={alertItem}>• The card details need updating</p>
                </td>
              </tr>
            </tbody>
          </table>

          {/* What to do */}
          <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={boxTable}>
            <tbody>
              <tr>
                <td align="left" style={infoBox}>
                  <p style={infoTitle}>What you can do</p>
                  <p style={infoText}>
                    To keep your subscription active and avoid any interruption to your financial tracking, please update your payment method.
                  </p>
                  {formattedRetryDate && (
                    <p style={retryText}>
                      We'll automatically retry the payment on <strong>{formattedRetryDate}</strong>.
                    </p>
                  )}
                </td>
              </tr>
            </tbody>
          </table>

          <EmailButton href={portalUrl}>Update Payment Method</EmailButton>

          {/* Reassurance */}
          <p style={{ ...emailStyles.small, margin: "0 0 24px 0" }}>
            Your data is safe. We're simply waiting for payment to restore full access. If you have any questions or need help, just reply to this email or contact us at{" "}
            <a href={`mailto:${supportEmail}`} style={emailStyles.link}>
              {supportEmail}
            </a>
            .
          </p>

          {/* Note about access */}
          <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ ...boxTable, margin: "0" }}>
            <tbody>
              <tr>
                <td align="left" style={noteBox}>
                  <p style={noteText}>
                    <strong>Note:</strong> Your subscription is currently marked as past due. You'll retain access for a grace period, but please update your payment soon to avoid any interruption.
                  </p>
                </td>
              </tr>
            </tbody>
          </table>
        </EmailLayout>
      </Body>
    </Html>
  );
};

export default PaymentFailedEmail;

const boxTable: React.CSSProperties = {
  borderCollapse: "separate",
  margin: "0 0 24px 0",
  width: "100%",
};

const alertBox: React.CSSProperties = {
  backgroundColor: "#fef2f2",
  borderRadius: "6px",
  padding: "20px 24px",
};

const alertTitle: React.CSSProperties = {
  ...emailStyles.small,
  color: "#991b1b",
  fontWeight: 700,
  margin: "0 0 8px 0",
};

const alertText: React.CSSProperties = {
  ...emailStyles.small,
  color: "#7f1d1d",
  margin: "0 0 8px 0",
};

const alertItem: React.CSSProperties = {
  ...emailStyles.small,
  color: "#7f1d1d",
  margin: "0",
};

const infoBox: React.CSSProperties = {
  backgroundColor: EMAIL_COLORS.footer,
  borderRadius: "6px",
  padding: "20px 24px",
};

const infoTitle: React.CSSProperties = {
  ...emailStyles.text,
  fontWeight: 700,
  margin: "0 0 8px 0",
};

const infoText: React.CSSProperties = {
  ...emailStyles.small,
  margin: "0",
};

const retryText: React.CSSProperties = {
  ...emailStyles.small,
  margin: "8px 0 0 0",
};

const noteBox: React.CSSProperties = {
  backgroundColor: "#fef3c7",
  borderRadius: "6px",
  padding: "12px 16px",
};

const noteText: React.CSSProperties = {
  ...emailStyles.small,
  color: "#92400e",
  margin: "0",
};
