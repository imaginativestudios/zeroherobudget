import * as React from "npm:react@18.3.1";

// Shared header, footer and colors for every Zero Hero email. The app emails
// and the stripe-webhook emails run in different places, so each keeps a copy
// of this file; below the import line the two must stay identical (a test
// compares them).
//
// The header is one full-width image of the teal band with the logo on it.
// Gmail's dark mode recolors a teal table cell and turns white text dark, but
// leaves images alone, so the band looks the same in light and dark mode.
// Permanent Lovable asset address: no token, nothing expires.
export const EMAIL_HEADER = {
  src: "https://zeroherobudget.com/__l5e/assets-v1/b35e580b-07d0-4a54-a5a0-6d82c19ce28f/zero-hero-email-header.png",
  width: 540,
  height: 90,
  alt: "Zero Hero",
} as const;

export const EMAIL_COLORS = {
  page: "#EEF3F3",
  letter: "#ffffff",
  brand: "#0F726A",
  text: "#1A202C",
  muted: "#5B6573",
  line: "#D9DEE3",
  footer: "#F6F9F9",
  danger: "#dc2626",
} as const;

export const EMAIL_FONT =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const EMAIL_TAGLINE = "Zero Hero. From balances due to a more balanced you.";

/** The one footer line: (c) sign, the current year, then the tagline. */
export const emailFooterLine = (year: number = new Date().getFullYear()): string =>
  `\u00A9 ${year} ${EMAIL_TAGLINE}`;

const heading: React.CSSProperties = {
  color: EMAIL_COLORS.brand,
  fontFamily: EMAIL_FONT,
  fontSize: "22px",
  fontStyle: "normal",
  fontWeight: 700,
  lineHeight: "28px",
  margin: "0 0 16px 0",
  padding: "0",
  textAlign: "left",
};

const text: React.CSSProperties = {
  color: EMAIL_COLORS.text,
  fontFamily: EMAIL_FONT,
  fontSize: "16px",
  fontStyle: "normal",
  lineHeight: "25px",
  margin: "0 0 16px 0",
  textAlign: "left",
};

const small: React.CSSProperties = {
  color: EMAIL_COLORS.muted,
  fontFamily: EMAIL_FONT,
  fontSize: "14px",
  fontStyle: "normal",
  lineHeight: "22px",
  margin: "0 0 16px 0",
  textAlign: "left",
};

export const emailStyles = {
  body: {
    backgroundColor: EMAIL_COLORS.page,
    color: EMAIL_COLORS.text,
    fontFamily: EMAIL_FONT,
    margin: "0",
    padding: "0",
  } as React.CSSProperties,
  heading,
  // Red is kept for account deletion and payment failed only.
  dangerHeading: { ...heading, color: EMAIL_COLORS.danger } as React.CSSProperties,
  text,
  small,
  link: { color: EMAIL_COLORS.brand, textDecoration: "underline" } as React.CSSProperties,
  divider: {
    borderTop: `1px solid ${EMAIL_COLORS.line}`,
    fontSize: "0",
    lineHeight: "0",
    margin: "24px 0",
  } as React.CSSProperties,
};

const plainTable: React.CSSProperties = { borderCollapse: "collapse" };

const pageTable: React.CSSProperties = {
  ...plainTable,
  backgroundColor: EMAIL_COLORS.page,
  width: "100%",
};

// 540px wide on desktop, shrinking with the screen on phones. Square corners.
const letterTable: React.CSSProperties = {
  ...plainTable,
  backgroundColor: EMAIL_COLORS.letter,
  maxWidth: "540px",
  width: "100%",
};

const headerCell: React.CSSProperties = {
  backgroundColor: EMAIL_COLORS.brand,
  fontSize: "0",
  lineHeight: "0",
  padding: "0",
};

// The color, size and line height style the alt text, which shows when images are blocked.
const headerImage: React.CSSProperties = {
  border: "0",
  color: "#ffffff",
  display: "block",
  fontFamily: EMAIL_FONT,
  fontSize: "24px",
  fontWeight: 700,
  height: "auto",
  lineHeight: "90px",
  maxWidth: "540px",
  outline: "none",
  textAlign: "center",
  textDecoration: "none",
  width: "100%",
};

const footerCell: React.CSSProperties = {
  backgroundColor: EMAIL_COLORS.footer,
  color: EMAIL_COLORS.muted,
  fontFamily: EMAIL_FONT,
  fontSize: "12px",
  fontStyle: "normal",
  lineHeight: "18px",
  padding: "24px 32px",
  textAlign: "center",
};

const buttonTable: React.CSSProperties = { ...plainTable, borderCollapse: "separate", margin: "0 0 24px 0" };

const buttonCell: React.CSSProperties = {
  backgroundColor: EMAIL_COLORS.brand,
  borderRadius: "6px",
};

const buttonLink: React.CSSProperties = {
  backgroundColor: EMAIL_COLORS.brand,
  borderRadius: "6px",
  color: "#ffffff",
  display: "inline-block",
  fontFamily: EMAIL_FONT,
  fontSize: "16px",
  fontStyle: "normal",
  fontWeight: 700,
  lineHeight: "20px",
  padding: "14px 28px",
  textDecoration: "none",
};

/** The teal button, left aligned. */
export const EmailButton = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <table role="presentation" cellPadding={0} cellSpacing={0} style={buttonTable}>
    <tbody>
      <tr>
        <td align="left" style={buttonCell}>
          <a href={href} target="_blank" style={buttonLink}>
            {children}
          </a>
        </td>
      </tr>
    </tbody>
  </table>
);

/**
 * The page, the white letter, the header band and the footer. `sidePadding` is
 * 32 everywhere except the two founder letters, which keep 40. The signup
 * letter has no footer.
 */
export const EmailLayout = ({
  children,
  footer = true,
  sidePadding = 32,
}: {
  children: React.ReactNode;
  footer?: boolean;
  sidePadding?: number;
}) => (
  <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={pageTable}>
    <tbody>
      <tr>
        <td align="center" style={{ padding: "30px 12px" }}>
          <table role="presentation" width={540} cellPadding={0} cellSpacing={0} style={letterTable}>
            <tbody>
              <tr>
                <td align="center" style={headerCell}>
                  <img
                    src={EMAIL_HEADER.src}
                    width={EMAIL_HEADER.width}
                    height={EMAIL_HEADER.height}
                    alt={EMAIL_HEADER.alt}
                    style={headerImage}
                  />
                </td>
              </tr>
              <tr>
                <td
                  align="left"
                  style={{
                    color: EMAIL_COLORS.text,
                    fontFamily: EMAIL_FONT,
                    fontSize: "16px",
                    lineHeight: "25px",
                    padding: `40px ${sidePadding}px 40px ${sidePadding}px`,
                    textAlign: "left",
                  }}
                >
                  {children}
                </td>
              </tr>
              {footer ? (
                <tr>
                  <td align="center" style={footerCell}>
                    {emailFooterLine()}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </td>
      </tr>
    </tbody>
  </table>
);
