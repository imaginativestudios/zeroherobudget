import { Body, Head, Html, Preview } from "@react-email/components";
import * as React from "react";
import { EMAIL_COLORS, EmailLayout, emailStyles } from "./email-layout";

interface DeletionCodeEmailProps {
  code: string;
}

export const DeletionCodeEmail = ({ code }: DeletionCodeEmailProps) => (
  <Html lang="en">
    <Head />
    <Preview>Your account deletion confirmation code</Preview>
    <Body style={emailStyles.body}>
      <EmailLayout>
        <h1 style={emailStyles.dangerHeading}>Account Deletion Request</h1>
        <p style={emailStyles.text}>
          You've requested to delete your Zero Hero account. To confirm this
          action, please enter the following code:
        </p>

        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={codeTable}>
          <tbody>
            <tr>
              <td align="center" style={codeCell}>
                {code}
              </td>
            </tr>
          </tbody>
        </table>

        <p style={emailStyles.small}>
          This code will expire in 10 minutes. If you didn't request this,
          please ignore this email and your account will remain safe.
        </p>

        <p style={warningText}>
          Warning: Account deletion is permanent and cannot be undone.
        </p>
      </EmailLayout>
    </Body>
  </Html>
);

const codeTable: React.CSSProperties = {
  borderCollapse: "separate",
  margin: "0 0 24px 0",
  width: "100%",
};

const codeCell: React.CSSProperties = {
  backgroundColor: "#f3f4f6",
  borderRadius: "6px",
  color: EMAIL_COLORS.text,
  fontFamily: "monospace",
  fontSize: "32px",
  fontWeight: 700,
  letterSpacing: "8px",
  lineHeight: "40px",
  padding: "24px",
  textAlign: "center",
};

const warningText: React.CSSProperties = {
  ...emailStyles.small,
  color: EMAIL_COLORS.danger,
  fontWeight: 500,
  margin: "0",
};

export default DeletionCodeEmail;
