import { Body, Head, Html, Preview } from "@react-email/components";
import * as React from "react";
import { EMAIL_COLORS, EMAIL_FONT, EmailLayout, emailStyles } from "./email-layout";
import { FounderSignoff, founderSignoffText } from "./founder-signoff";

export const SIGNUP_WELCOME_SUBJECT = "Welcome to Zero Hero!";

/** "Hi {first_name}," when a non-empty first name is stored, otherwise "Hi there,". */
export const signupGreeting = (firstName?: string | null): string => {
  const name = (firstName ?? "").trim();
  return name ? `Hi ${name},` : "Hi there,";
};

// One source for the wording so the html and plain text versions cannot drift.
export const signupWelcomeParagraphs = (firstName?: string | null): string[] => [
  signupGreeting(firstName),
  "Thank you so much for signing up for Zero Hero! I'm Gina, and I built it after we paid off more than $75K in debt. It took us four years, and I wish we'd had something like this back then.",
  "If you ever have a question, an idea, or just want to tell me how your plan is going, reply to this email anytime. It comes straight to me and I read every one.",
  "Thank you!",
];

export const SIGNUP_WELCOME_PS = "PS: Zero Hero will never email you to ask for your password.";

export const signupWelcomeText = (firstName?: string | null): string =>
  [...signupWelcomeParagraphs(firstName), founderSignoffText, SIGNUP_WELCOME_PS].join("\n\n");

export const SignupWelcomeEmail = ({ firstName }: { firstName?: string | null }) => (
  <Html lang="en">
    <Head />
    <Preview>Thank you so much for signing up for Zero Hero!</Preview>
    <Body style={emailStyles.body}>
      <EmailLayout footer={false} sidePadding={40}>
        {signupWelcomeParagraphs(firstName).map((paragraph, index) => (
          <p key={index} style={text}>
            {paragraph}
          </p>
        ))}
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={plain}>
          <tbody>
            <tr>
              <td align="left" style={signoffCell}>
                <FounderSignoff />
              </td>
            </tr>
            <tr>
              <td align="left" style={psCell}>
                {SIGNUP_WELCOME_PS}
              </td>
            </tr>
          </tbody>
        </table>
      </EmailLayout>
    </Body>
  </Html>
);

export default SignupWelcomeEmail;

const plain: React.CSSProperties = { borderCollapse: "collapse" };

const text: React.CSSProperties = { ...emailStyles.text, margin: "0 0 17px 0" };

const signoffCell: React.CSSProperties = { padding: "0 0 22px 0" };

const psCell: React.CSSProperties = {
  borderTop: `1px solid ${EMAIL_COLORS.line}`,
  color: EMAIL_COLORS.text,
  fontFamily: EMAIL_FONT,
  fontSize: "14px",
  fontStyle: "normal",
  lineHeight: "22px",
  padding: "16px 0 0 0",
  textAlign: "left",
};
