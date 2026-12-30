import { Body, Head, Html, Preview } from "@react-email/components";
import * as React from "react";
import { EMAIL_IMAGES, FounderSignoff, founderSignoffText } from "./founder-signoff";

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
    <Body style={body}>
      <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={page}>
        <tbody>
          <tr>
            <td align="center" style={pageCell}>
              <table role="presentation" width={540} cellPadding={0} cellSpacing={0} style={letter}>
                <tbody>
                  <tr>
                    <td align="center" height={90} style={band}>
                      <img
                        src={EMAIL_IMAGES.logo.src}
                        width={EMAIL_IMAGES.logo.width}
                        height={EMAIL_IMAGES.logo.height}
                        alt={EMAIL_IMAGES.logo.alt}
                        style={logo}
                      />
                    </td>
                  </tr>
                  <tr>
                    <td align="left" style={content}>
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
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>
    </Body>
  </Html>
);

export default SignupWelcomeEmail;

const fontFamily =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

const body: React.CSSProperties = {
  backgroundColor: "#EEF3F3",
  color: "#1A202C",
  fontFamily,
  margin: "0",
  padding: "0",
};

const plain: React.CSSProperties = { borderCollapse: "collapse" };

const page: React.CSSProperties = { ...plain, backgroundColor: "#EEF3F3", width: "100%" };

const pageCell: React.CSSProperties = { padding: "30px 12px" };

// 540px wide on desktop, shrinking with the screen on phones.
const letter: React.CSSProperties = {
  ...plain,
  backgroundColor: "#ffffff",
  maxWidth: "540px",
  width: "100%",
};

const band: React.CSSProperties = {
  backgroundColor: "#0F726A",
  height: "90px",
  padding: "0 24px",
  textAlign: "center",
};

// The color and size style the alt text, which shows when images are blocked.
const logo: React.CSSProperties = {
  border: "0",
  color: "#ffffff",
  display: "block",
  fontFamily,
  fontSize: "24px",
  fontWeight: 700,
  lineHeight: "40px",
  margin: "0 auto",
  outline: "none",
  textDecoration: "none",
};

const content: React.CSSProperties = {
  color: "#1A202C",
  fontFamily,
  padding: "40px 40px 40px 40px",
  textAlign: "left",
};

const text: React.CSSProperties = {
  color: "#1A202C",
  fontFamily,
  fontSize: "16px",
  fontStyle: "normal",
  lineHeight: "25px",
  margin: "0 0 17px 0",
  textAlign: "left",
};

const signoffCell: React.CSSProperties = { padding: "0 0 22px 0" };

const psCell: React.CSSProperties = {
  borderTop: "1px solid #D9DEE3",
  color: "#1A202C",
  fontFamily,
  fontSize: "14px",
  fontStyle: "normal",
  lineHeight: "22px",
  padding: "16px 0 0 0",
  textAlign: "left",
};
