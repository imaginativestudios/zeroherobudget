// Every Zero Hero email shares one header, one set of colors and one footer.
// The app emails and the stripe-webhook emails each keep a copy of the shared
// file, so this checks the two match and that every template uses it.
import { readFileSync } from "node:fs";
import path from "node:path";
import * as React from "react";
import { describe, expect, test } from "vitest";
import { renderEmail } from "@/lib/api/email.server";
import { DeletionCodeEmail } from "@/lib/api/emails/deletion-code";
import { EMAIL_COLORS, EMAIL_HEADER, emailFooterLine } from "@/lib/api/emails/email-layout";
import { HouseholdInviteEmail } from "@/lib/api/emails/household-invite";
import { SignupWelcomeEmail } from "@/lib/api/emails/signup-welcome";
import { WaitlistWelcomeEmail } from "@/lib/api/emails/waitlist-welcome";
import headerAsset from "@/assets/email/zero-hero-email-header.png.asset.json";

const root = path.resolve(__dirname, "../..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const APP = "src/lib/api/emails";
const WEBHOOK = "supabase/functions/stripe-webhook/_templates";
const appTemplates = ["signup-welcome", "deletion-code", "waitlist-welcome", "household-invite"];
const webhookTemplates = ["subscription-welcome", "payment-failed", "subscription-canceled"];
const allFiles = [
  ...appTemplates.map((name) => `${APP}/${name}.tsx`),
  ...webhookTemplates.map((name) => `${WEBHOOK}/${name}.tsx`),
  `${APP}/email-layout.tsx`,
  `${WEBHOOK}/email-layout.tsx`,
  `${APP}/founder-signoff.tsx`,
  `${WEBHOOK}/founder-signoff.tsx`,
];

// React adds image preload hints to <head>, which mail apps drop, so the checks read the body.
const body = (html: string) => html.slice(html.indexOf("<body")).replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
const visibleText = (html: string) => body(html).replace(/<[^>]+>/g, "");
const year = new Date().getFullYear();

const rendered = {
  deletion: () => renderEmail(React.createElement(DeletionCodeEmail, { code: "123456" })),
  waitlist: () =>
    renderEmail(
      React.createElement(WaitlistWelcomeEmail, { email: "a@example.com", confirmationUrl: "https://example.com/c?t=abc" }),
    ),
  invite: () =>
    renderEmail(
      React.createElement(HouseholdInviteEmail, {
        inviterName: "Sam",
        householdName: "Home",
        inviteeEmail: "b@example.com",
        role: "member",
        inviteUrl: "https://example.com/accept?token=abc",
      }),
    ),
  signup: () => renderEmail(React.createElement(SignupWelcomeEmail, { firstName: "Sam" })),
};

describe("shared email layout", () => {
  test("the app copy and the stripe-webhook copy are identical below the import line", () => {
    const below = (file: string) => read(file).split("\n").slice(1).join("\n");
    const app = below(`${APP}/email-layout.tsx`);
    expect(app.length).toBeGreaterThan(1000);
    expect(below(`${WEBHOOK}/email-layout.tsx`)).toBe(app);
  });

  test("the header is the hosted band image at a full permanent address", () => {
    expect(EMAIL_HEADER).toEqual({
      src: "https://zeroherobudget.com" + headerAsset.url,
      width: 540,
      height: 90,
      alt: "Zero Hero",
    });
    expect(headerAsset.original_filename).toBe("zero-hero-email-header.png");
    expect(EMAIL_HEADER.src).toMatch(/^https:\/\/zeroherobudget\.com\/__l5e\/assets-v1\/[0-9a-f-]{36}\/[a-z0-9-]+\.png$/);
  });

  test("the footer is one line: the (c) sign, the current year and the tagline", () => {
    expect(emailFooterLine(2031)).toBe("\u00A9 2031 Zero Hero. From balances due to a more balanced you.");
    expect(emailFooterLine()).toBe(`\u00A9 ${year} Zero Hero. From balances due to a more balanced you.`);
  });

  test("the colors are the agreed ones, and the old teal is gone from every email file", () => {
    expect(EMAIL_COLORS).toMatchObject({
      page: "#EEF3F3",
      brand: "#0F726A",
      text: "#1A202C",
      muted: "#5B6573",
      footer: "#F6F9F9",
    });
    for (const file of allFiles) expect(read(file), file).not.toMatch(/0D7377/i);
  });

  test("every template uses the shared layout and has no italics", () => {
    for (const file of allFiles.slice(0, 7)) {
      const source = read(file);
      expect(source, file).toMatch(/<EmailLayout\b/);
      expect(source, file).not.toMatch(/<em\b|<i\b|italic/);
      // No text-only header and no hand-written footer left behind.
      expect(source, file).not.toMatch(/Zero Hero<\/Heading>|©|From balances due/);
    }
  });

  test("red headings stay only on account deletion and payment failed", () => {
    const usesRed = allFiles.slice(0, 7).filter((file) => read(file).includes("emailStyles.dangerHeading"));
    expect(usesRed).toEqual([`${APP}/deletion-code.tsx`, `${WEBHOOK}/payment-failed.tsx`]);
  });
});

describe("app emails, rendered", () => {
  test.each(["deletion", "waitlist", "invite"] as const)("%s has the band header, the letter and the one-line footer", async (name) => {
    const html = body(await rendered[name]());
    const header = (html.match(/<img\b[^>]*>/g) ?? [])[0] ?? "";
    expect(header).toContain(EMAIL_HEADER.src);
    expect(header).toContain('width="540"');
    expect(header).toContain('height="90"');
    expect(header).toContain('alt="Zero Hero"');
    expect(header).toMatch(/display:\s*block/);
    expect(header).toMatch(/border:\s*0/);
    expect(header).toMatch(/width:\s*100%/);
    expect(header).toMatch(/height:\s*auto/);
    // Alt text styling, for when images are blocked.
    expect(header).toMatch(/color:\s*#ffffff/i);
    expect(header).toMatch(/font-weight:\s*700/);
    expect(header).toMatch(/font-size:\s*24px/);
    // The band sits in a teal cell with no padding around it.
    expect(html).toMatch(/<td[^>]*style="[^"]*background-color:\s*#0F726A[^"]*padding:\s*0[;"][^>]*>\s*<img/);

    expect(html).toMatch(/background-color:\s*#EEF3F3/);
    expect(html).toMatch(/max-width:\s*540px/);
    expect(html).toMatch(/padding:\s*40px 32px 40px 32px/);
    expect(html).toMatch(/font-size:\s*16px;[^"]*line-height:\s*25px/);
    expect(html).not.toMatch(/0D7377/i);

    const footers = html.split("From balances due to a more balanced you.").length - 1;
    expect(footers).toBe(1);
    expect(visibleText(html)).toContain(`\u00A9 ${year} Zero Hero. From balances due to a more balanced you.`);
    expect(html).toMatch(/background-color:\s*#F6F9F9[^"]*font-size:\s*12px/);

    expect(html).not.toMatch(/<em\b|<i\b|font-style:\s*italic/);
    expect(/[\u2013\u2014]|\p{Extended_Pictographic}/u.test(visibleText(html).replace("\u00A9", ""))).toBe(false);
  });

  test("headings are 22px bold: teal, or red on account deletion", async () => {
    const heading = (html: string) => body(html).match(/<h1\b[^>]*>/)?.[0] ?? "";
    for (const name of ["waitlist", "invite"] as const) {
      const tag = heading(await rendered[name]());
      expect(tag).toMatch(/color:\s*#0F726A/);
      expect(tag).toMatch(/font-size:\s*22px/);
      expect(tag).toMatch(/font-weight:\s*700/);
      expect(tag).toMatch(/text-align:\s*left/);
    }
    expect(heading(await rendered.deletion())).toMatch(/color:\s*#dc2626/);
  });

  test("buttons are teal with white bold 16px text, 6px corners and 14px by 28px padding", async () => {
    for (const [name, label] of [["waitlist", "Confirm my email"], ["invite", "Accept Invitation"]] as const) {
      const html = body(await rendered[name]());
      const link = html.match(new RegExp(`<a\\b[^>]*>${label}</a>`))?.[0] ?? "";
      expect(link, name).toMatch(/background-color:\s*#0F726A/);
      expect(link).toMatch(/color:\s*#ffffff/i);
      expect(link).toMatch(/font-size:\s*16px/);
      expect(link).toMatch(/font-weight:\s*700/);
      expect(link).toMatch(/border-radius:\s*6px/);
      expect(link).toMatch(/padding:\s*14px 28px/);
    }
  });

  test("the wording is kept", async () => {
    const waitlist = visibleText(await rendered.waitlist());
    expect(waitlist).toContain("We received a request to add a@example.com to the Zero Hero waitlist.");
    expect(waitlist).toContain("Questions or want to leave the waitlist? Reply to this email.");
    const invite = visibleText(await rendered.invite());
    expect(invite).toContain("This invitation expires in 7 days. If you didn't expect this, you can ignore this email.");
    expect(invite).toContain("https://example.com/accept?token=abc");
    const deletion = visibleText(await rendered.deletion());
    expect(deletion).toContain("123456");
    expect(deletion).toContain("Warning: Account deletion is permanent and cannot be undone.");
  });

  test("the signup letter takes the header only: 40px sides and no footer", async () => {
    const html = body(await rendered.signup());
    expect((html.match(/<img\b[^>]*>/g) ?? [])[0]).toContain(EMAIL_HEADER.src);
    expect(html).toMatch(/padding:\s*40px 40px 40px 40px/);
    expect(html).not.toContain("From balances due");
  });
});

describe("stripe-webhook emails", () => {
  test("the two founder letters keep 40px sides; the others use 32px", () => {
    expect(read(`${WEBHOOK}/subscription-welcome.tsx`)).toContain("<EmailLayout sidePadding={40}>");
    expect(read(`${WEBHOOK}/payment-failed.tsx`)).toContain("<EmailLayout>");
    expect(read(`${WEBHOOK}/subscription-canceled.tsx`)).toContain("<EmailLayout>");
  });

  test("payment failed: reworded reassurance and no warning emoji in the body", () => {
    const source = read(`${WEBHOOK}/payment-failed.tsx`);
    expect(source).toContain("Your data is safe. We're simply waiting for payment to restore full access.");
    expect(/[\u2013\u2014]|\p{Extended_Pictographic}/u.test(source)).toBe(false);
  });

  test("subscription canceled: reworded thanks and no wave emoji in the body", () => {
    const source = read(`${WEBHOOK}/subscription-canceled.tsx`).replace(/\s+/g, " ");
    expect(source).toContain(
      "Thank you for trusting us with your <strong>{planDisplayName}</strong>. We hope Zero Hero helped you make progress on your debt.",
    );
    expect(source).not.toMatch(/financial adventure|light the way/);
    expect(/[\u2013\u2014]|\p{Extended_Pictographic}/u.test(source)).toBe(false);
  });
});
