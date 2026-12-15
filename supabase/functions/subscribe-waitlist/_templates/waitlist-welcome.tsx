import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from 'npm:@react-email/components@0.0.22';
import * as React from 'npm:react@18.3.1';

interface WaitlistWelcomeEmailProps {
  email: string;
  confirmationUrl: string;
}

export const WaitlistWelcomeEmail = ({ email, confirmationUrl }: WaitlistWelcomeEmailProps) => (
  <Html>
    <Head />
    <Preview>Confirm your Zero Hero waitlist signup</Preview>
    <Body style={main}>
      <Container style={container}>
        {/* Header with solid background */}
        <Section style={header}>
          <Heading style={headerTitle}>Zero Hero</Heading>
        </Section>

        {/* Main content */}
        <Section style={content}>
          <Heading style={h2}>Confirm your email</Heading>

          <Text style={paragraph}>
            We received a request to add {email} to the Zero Hero waitlist.
          </Text>

          <Text style={paragraph}>
            Click the button below within 24 hours to confirm your address and join the list.
          </Text>

          <Section style={boxSection}>
            <Button href={confirmationUrl} style={button}>Confirm my email</Button>
          </Section>

          <Text style={paragraph}>
            If you did not request this, you can ignore this email. Your address will not be added to the list.
          </Text>

          <Section style={divider} />

          <Text style={footer}>
            Questions? Reply to this email.
            <br />
            <strong>- The Zero Hero Team</strong>
          </Text>
        </Section>

        {/* Footer */}
        <Section style={footerSection}>
          <Text style={footerText}>
            © 2026 Zero Hero. From balances due to a more balanced you.
          </Text>
          <Text style={footerText}>
            Questions or want to leave the waitlist? Reply to this email.
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

export default WaitlistWelcomeEmail;

// Styles - clean, professional, no spam triggers
const main = {
  backgroundColor: '#f6f9fc',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
};

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  maxWidth: '600px',
  borderRadius: '8px',
  overflow: 'hidden',
};

const header = {
  backgroundColor: '#0D7377',
  padding: '32px 30px',
  textAlign: 'center' as const,
};

const headerTitle = {
  color: '#ffffff',
  fontSize: '28px',
  fontWeight: 'bold',
  margin: '0',
  lineHeight: '1.2',
};

const content = {
  padding: '40px 30px',
};

const h2 = {
  color: '#0D7377',
  fontSize: '22px',
  fontWeight: 'bold',
  marginTop: '0',
  marginBottom: '20px',
};

const paragraph = {
  color: '#333333',
  fontSize: '16px',
  lineHeight: '1.6',
  margin: '16px 0',
};

const boxSection = {
  margin: '24px 0',
  textAlign: 'center' as const,
};

const button = {
  backgroundColor: '#0D7377',
  borderRadius: '8px',
  color: '#ffffff',
  display: 'inline-block',
  fontSize: '16px',
  fontWeight: 'bold',
  padding: '14px 24px',
  textDecoration: 'none',
};

const listItem = {
  color: '#333333',
  fontSize: '15px',
  lineHeight: '1.6',
  margin: '8px 0',
};

const divider = {
  borderTop: '1px solid #e5e7eb',
  margin: '32px 0',
};

const footer = {
  color: '#6B7280',
  fontSize: '14px',
  lineHeight: '1.6',
  marginTop: '30px',
};

const footerSection = {
  backgroundColor: '#f9fafb',
  padding: '20px 30px',
  textAlign: 'center' as const,
};

const footerText = {
  color: '#9CA3AF',
  fontSize: '12px',
  margin: '0',
};
