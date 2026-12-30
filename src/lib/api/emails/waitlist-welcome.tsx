import { Body, Head, Html, Preview } from "@react-email/components";
import * as React from "react";
import { EmailButton, EmailLayout, emailStyles } from "./email-layout";

interface WaitlistWelcomeEmailProps {
  email: string;
  confirmationUrl: string;
}

export const WaitlistWelcomeEmail = ({ email, confirmationUrl }: WaitlistWelcomeEmailProps) => (
  <Html lang="en">
    <Head />
    <Preview>Confirm your Zero Hero waitlist signup</Preview>
    <Body style={emailStyles.body}>
      <EmailLayout>
        <h1 style={emailStyles.heading}>Confirm your email</h1>

        <p style={emailStyles.text}>
          We received a request to add {email} to the Zero Hero waitlist.
        </p>

        <p style={{ ...emailStyles.text, margin: "0 0 24px 0" }}>
          Click the button below within 24 hours to confirm your address and join the list.
        </p>

        <EmailButton href={confirmationUrl}>Confirm my email</EmailButton>

        <p style={emailStyles.text}>
          If you did not request this, you can ignore this email. Your address will not be added to the list.
        </p>

        <div style={emailStyles.divider} />

        <p style={emailStyles.small}>
          Questions? Reply to this email.
          <br />
          <strong>- The Zero Hero Team</strong>
        </p>

        <p style={{ ...emailStyles.small, margin: "0" }}>
          Questions or want to leave the waitlist? Reply to this email.
        </p>
      </EmailLayout>
    </Body>
  </Html>
);

export default WaitlistWelcomeEmail;
