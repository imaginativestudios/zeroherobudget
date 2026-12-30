// The two founder letters: the signup welcome (app) and the subscriber welcome
// (stripe-webhook). Covers the shared sign-off, the PS, the three images and
// the greeting fallback.
import { readFileSync } from "node:fs";
import path from "node:path";
import * as React from "react";
import { describe, expect, test } from "vitest";
import { renderEmail } from "@/lib/api/email.server";
import { EMAIL_HEADER } from "@/lib/api/emails/email-layout";
import { EMAIL_IMAGES, FOUNDER_NAME, FOUNDER_TITLE, founderSignoffText } from "@/lib/api/emails/founder-signoff";
import {
  SIGNUP_WELCOME_PS,
  SignupWelcomeEmail,
  signupWelcomeParagraphs,
  signupWelcomeText,
} from "@/lib/api/emails/signup-welcome";
import logoAsset from "@/assets/email/zero-hero-email-logo.png.asset.json";
import photoAsset from "@/assets/email/gina-founder-photo-v2.png.asset.json";
import signatureAsset from "@/assets/email/gina-signature-v2.png.asset.json";

const root = path.resolve(__dirname, "../..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const render = (firstName: string | null) => renderEmail(React.createElement(SignupWelcomeEmail, { firstName }));
// React adds image preload hints to <head>, which mail apps drop, so the checks read the body.
const decode = (html: string) =>
  html.slice(html.indexOf("<body")).replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
const imgTags = (html: string) => html.match(/<img\b[^>]*>/g) ?? [];
const SITE = "https://zeroherobudget.com";

describe("founder sign-off", () => {
  test("the app copy and the stripe-webhook copy are identical below the import line", () => {
    const body = (file: string) => read(file).split("\n").slice(1).join("\n");
    const app = body("src/lib/api/emails/founder-signoff.tsx");
    expect(app.length).toBeGreaterThan(500);
    expect(body("supabase/functions/stripe-webhook/_templates/founder-signoff.tsx")).toBe(app);
  });

  test("names the founder and her title as real text", () => {
    expect(FOUNDER_NAME).toBe("Gina Bartley");
    expect(FOUNDER_TITLE).toBe("Founder, Zero Hero");
    expect(founderSignoffText).toBe("Gina Bartley\nFounder, Zero Hero");
  });

  test("the three images are the hosted assets, at full permanent addresses, with their sizes and alt text", () => {
    expect(EMAIL_IMAGES.logo).toEqual({ src: SITE + logoAsset.url, width: 230, height: 40, alt: "Zero Hero" });
    expect(EMAIL_IMAGES.signature).toEqual({
      src: SITE + signatureAsset.url,
      width: 220,
      height: 78,
      alt: "Gina Bartley's signature",
    });
    expect(EMAIL_IMAGES.photo).toEqual({
      src: SITE + photoAsset.url,
      width: 150,
      height: 150,
      alt: "Photo of Gina Bartley",
    });
    expect(photoAsset.original_filename).toBe("gina-founder-photo-v2.png");
    // The earlier signature sat on white, which showed as a white box in dark mode.
    expect(signatureAsset.original_filename).toBe("gina-signature-v2.png");
    for (const image of Object.values(EMAIL_IMAGES)) {
      expect(image.src).toMatch(/^https:\/\/zeroherobudget\.com\/__l5e\/assets-v1\/[0-9a-f-]{36}\/[a-z0-9-]+\.png$/);
    }
  });
});

describe("signup welcome email", () => {
  test("the HTML shows the letter, the sign-off in order, then the PS", async () => {
    const html = decode(await render("Sam"));
    for (const paragraph of signupWelcomeParagraphs("Sam")) expect(html).toContain(paragraph);
    const order = [
      "Thank you!",
      "Gina Bartley</strong>",
      "Founder, Zero Hero",
      EMAIL_IMAGES.signature.src,
      EMAIL_IMAGES.photo.src,
      SIGNUP_WELCOME_PS,
    ].map((piece) => html.indexOf(piece));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html.indexOf(EMAIL_HEADER.src)).toBeGreaterThanOrEqual(0);
    expect(html.indexOf(EMAIL_HEADER.src)).toBeLessThan(html.indexOf("Hi Sam,"));
    // The small logo on a teal cell is gone: the header is one band image.
    expect(html).not.toContain(EMAIL_IMAGES.logo.src);
    expect(html).not.toContain("/gina-signature.png");
    expect(html).not.toContain("gina-founder-photo.png");
  });

  test("every image has its size, alt text, display block and no border", async () => {
    const tags = imgTags(decode(await render("Sam")));
    expect(tags).toHaveLength(3);
    for (const image of [EMAIL_HEADER, EMAIL_IMAGES.signature, EMAIL_IMAGES.photo]) {
      const tag = tags.find((candidate) => candidate.includes(image.src));
      expect(tag, image.src).toBeDefined();
      expect(tag).toContain(`width="${image.width}"`);
      expect(tag).toContain(`height="${image.height}"`);
      expect(tag).toContain(`alt="${image.alt}"`);
      expect(tag).toMatch(/display:\s*block/);
      expect(tag).toMatch(/border:\s*0/);
      expect(tag).not.toContain("border-radius");
    }
    const logo = tags.find((candidate) => candidate.includes(EMAIL_HEADER.src)) ?? "";
    expect(logo).toMatch(/color:\s*#ffffff/i);
    expect(logo).toMatch(/font-weight:\s*700/);
    expect(logo).toMatch(/font-size:\s*24px/);
  });

  test("follows the approved layout: page, letter, band and text sizes", async () => {
    const html = await render("Sam");
    expect(html).toMatch(/background-color:\s*#EEF3F3/);
    expect(html).toMatch(/max-width:\s*540px/);
    expect(html).toMatch(/background-color:\s*#0F726A/);
    expect(html).toMatch(/font-size:\s*16px;[^"]*line-height:\s*25px/);
    expect(html).toMatch(/font-size:\s*14px/);
    expect(html).toMatch(/padding:\s*40px 40px 40px 40px/);
    // A founder letter with no footer.
    expect(html).not.toContain("From balances due");
  });

  test("falls back to Hi there, and uses no italics, dashes or emoji", async () => {
    const html = decode(await render(null));
    expect(html).toContain("Hi there,");
    expect(decode(await render("   "))).toContain("Hi there,");
    expect(html).not.toMatch(/<em\b|<i\b|font-style:\s*italic/);
    expect(/[\u2013\u2014]|\p{Extended_Pictographic}/u.test(html.replace(/<[^>]+>/g, ""))).toBe(false);
  });

  test("the plain text ends with the sign-off and the PS, and carries no images", () => {
    const text = signupWelcomeText("Sam");
    expect(
      text.endsWith(
        "Thank you!\n\nGina Bartley\nFounder, Zero Hero\n\nPS: Zero Hero will never email you to ask for your password.",
      ),
    ).toBe(true);
    expect(text).not.toContain("__l5e");
    expect(text).not.toContain("signature");
  });
});

describe("subscriber welcome email", () => {
  const template = read("supabase/functions/stripe-webhook/_templates/subscription-welcome.tsx");

  test("ends with the shared sign-off and has no PS", () => {
    expect(template).toContain('import { FounderSignoff } from "./founder-signoff.tsx";');
    const thanks = template.indexOf("Thank you!</p>");
    const signoff = template.indexOf("<FounderSignoff />");
    const manage = template.indexOf("Need to manage your subscription?");
    expect(thanks).toBeGreaterThanOrEqual(0);
    expect(signoff).toBeGreaterThan(thanks);
    expect(manage).toBeGreaterThan(signoff);
    expect(template).not.toMatch(/PS:|password/);
    expect(template).not.toMatch(/^\s*Gina\s*$/m);
  });

  test("is sent with a plain text version rendered from the same template", () => {
    const source = read("supabase/functions/stripe-webhook/index.ts");
    expect(source).toContain("const html = await renderAsync(welcomeEmail);");
    expect(source).toContain("const text = await renderAsync(welcomeEmail, { plainText: true });");
    const send = source.slice(source.indexOf('subject: "Thank you for subscribing to Zero Hero!"'));
    expect(send.slice(0, 120)).toMatch(/html,\s*text,/);
  });
});
