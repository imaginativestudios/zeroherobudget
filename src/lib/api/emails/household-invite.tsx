import { Body, Head, Html, Preview } from "@react-email/components";
import * as React from "react";
import { EMAIL_COLORS, EmailButton, EmailLayout, emailStyles } from "./email-layout";

interface HouseholdInviteEmailProps {
  inviterName: string;
  householdName: string;
  inviteeEmail: string;
  role: string;
  inviteUrl: string;
}

export const HouseholdInviteEmail = ({
  inviterName,
  householdName,
  inviteeEmail,
  role,
  inviteUrl,
}: HouseholdInviteEmailProps) => (
  <Html lang="en">
    <Head />
    <Preview>{inviterName} invited you to join {householdName} on Zero Hero</Preview>
    <Body style={emailStyles.body}>
      <EmailLayout>
        <h1 style={emailStyles.heading}>You're Invited</h1>

        <p style={emailStyles.text}>
          <strong>{inviterName}</strong> invited you to join "<strong>{householdName}</strong>" on Zero Hero as a <strong>{role}</strong>.
        </p>

        {/* Benefits box */}
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={boxTable}>
          <tbody>
            <tr>
              <td align="left" style={boxCell}>
                <p style={listItem}>- Shared budgets and expense tracking</p>
                <p style={listItem}>- Collaborative debt payoff planning</p>
                <p style={{ ...listItem, margin: "0" }}>- Real-time financial insights</p>
              </td>
            </tr>
          </tbody>
        </table>

        <p style={{ ...emailStyles.text, margin: "0 0 24px 0" }}>
          Click below to accept your invitation.
        </p>

        <EmailButton href={inviteUrl}>Accept Invitation</EmailButton>

        <p style={{ ...emailStyles.small, margin: "0" }}>
          Or copy and paste this link into your browser:
          <br />
          <span style={linkText}>{inviteUrl}</span>
        </p>

        <div style={emailStyles.divider} />

        <p style={emailStyles.small}>
          This invitation expires in 7 days. If you didn't expect this, you can ignore this email.
        </p>

        <p style={{ ...emailStyles.small, margin: "0" }}>
          Questions? Reply to this email.
          <br />
          <strong>- The Zero Hero Team</strong>
        </p>
      </EmailLayout>
    </Body>
  </Html>
);

export default HouseholdInviteEmail;

const boxTable: React.CSSProperties = {
  borderCollapse: "separate",
  margin: "0 0 24px 0",
  width: "100%",
};

const boxCell: React.CSSProperties = {
  backgroundColor: EMAIL_COLORS.footer,
  borderRadius: "6px",
  padding: "20px 24px",
};

const listItem: React.CSSProperties = {
  ...emailStyles.text,
  margin: "0 0 8px 0",
};

const linkText: React.CSSProperties = {
  color: EMAIL_COLORS.brand,
  wordBreak: "break-all",
};
