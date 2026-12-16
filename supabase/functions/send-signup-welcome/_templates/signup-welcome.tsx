import { Body, Head, Html, Preview, Text } from "npm:@react-email/components@0.0.22";
import * as React from "npm:react@18.3.1";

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
  "Thank you!\nGina",
];

export const signupWelcomeText = (firstName?: string | null): string =>
  signupWelcomeParagraphs(firstName).join("\n\n");

export const SignupWelcomeEmail = ({ firstName }: { firstName?: string | null }) => (
  <Html>
    <Head />
    <Preview>Thank you so much for signing up for Zero Hero!</Preview>
    <Body style={body}>
      {signupWelcomeParagraphs(firstName).map((paragraph, index) => (
        <Text key={index} style={text}>
          {paragraph.split("\n").map((line, lineIndex) => (
            <React.Fragment key={lineIndex}>
              {lineIndex > 0 && <br />}
              {line}
            </React.Fragment>
          ))}
        </Text>
      ))}
    </Body>
  </Html>
);

export default SignupWelcomeEmail;

const body: React.CSSProperties = {
  backgroundColor: "#ffffff",
  color: "#1a202c",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  margin: "0",
  padding: "24px",
  textAlign: "left",
};

const text: React.CSSProperties = {
  fontSize: "16px",
  lineHeight: "24px",
  margin: "0 0 16px 0",
  maxWidth: "560px",
};
