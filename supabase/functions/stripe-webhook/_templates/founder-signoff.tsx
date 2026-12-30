import * as React from "npm:react@18.3.1";

// Shared sign-off for the founder letters. The app email and the stripe-webhook
// email run in different places, so each keeps a copy of this file; below the
// import line the two must stay identical (a test compares them).
//
// The images are permanent Lovable asset addresses: no token, nothing expires.
const ASSETS = "https://zeroherobudget.com/__l5e/assets-v1";

export const EMAIL_IMAGES = {
  // No longer shown: the header is now one band image (see email-layout).
  // Kept because emails already sent point at it.
  logo: {
    src: `${ASSETS}/2277f21e-2c7c-4b98-99ff-669c05b7a5de/zero-hero-email-logo.png`,
    width: 230,
    height: 40,
    alt: "Zero Hero",
  },
  signature: {
    src: `${ASSETS}/9568bd51-e546-42fa-992d-62cbdc3a8131/gina-signature-v2.png`,
    width: 220,
    height: 78,
    alt: "Gina Bartley's signature",
  },
  photo: {
    src: `${ASSETS}/4c6c112b-8ae7-4481-bc6d-0f7f0ad00705/gina-founder-photo-v2.png`,
    width: 150,
    height: 150,
    alt: "Photo of Gina Bartley",
  },
} as const;

export const FOUNDER_NAME = "Gina Bartley";
export const FOUNDER_TITLE = "Founder, Zero Hero";

/** The sign-off as plain text: the name and title, without the images. */
export const founderSignoffText = `${FOUNDER_NAME}\n${FOUNDER_TITLE}`;

const fontFamily =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

const signoffTable: React.CSSProperties = {
  borderCollapse: "collapse",
  margin: "0",
};

const nameCell: React.CSSProperties = {
  color: "#1A202C",
  fontFamily,
  fontSize: "16px",
  fontStyle: "normal",
  lineHeight: "25px",
  padding: "0",
  textAlign: "left",
};

const image: React.CSSProperties = {
  border: "0",
  color: "#1A202C",
  display: "block",
  fontFamily,
  fontSize: "14px",
  outline: "none",
  textDecoration: "none",
};

/** Name, title, signature and photo, left aligned, in that order. */
export const FounderSignoff = () => (
  <table role="presentation" align="left" cellPadding={0} cellSpacing={0} style={signoffTable}>
    <tbody>
      <tr>
        <td align="left" style={nameCell}>
          <strong style={{ fontWeight: 700 }}>{FOUNDER_NAME}</strong>
          <br />
          {FOUNDER_TITLE}
        </td>
      </tr>
      <tr>
        <td align="left" style={{ padding: "18px 0 0 0" }}>
          <img
            src={EMAIL_IMAGES.signature.src}
            width={EMAIL_IMAGES.signature.width}
            height={EMAIL_IMAGES.signature.height}
            alt={EMAIL_IMAGES.signature.alt}
            style={image}
          />
        </td>
      </tr>
      <tr>
        <td align="left" style={{ padding: "20px 0 0 0" }}>
          <img
            src={EMAIL_IMAGES.photo.src}
            width={EMAIL_IMAGES.photo.width}
            height={EMAIL_IMAGES.photo.height}
            alt={EMAIL_IMAGES.photo.alt}
            style={image}
          />
        </td>
      </tr>
    </tbody>
  </table>
);
