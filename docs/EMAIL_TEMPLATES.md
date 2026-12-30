# Zero Hero Email Templates

> **Single source of truth** for all email designs used in the Zero Hero application.

---

## Table of Contents

1. [Design System](#design-system)
2. [Deliverability Best Practices](#deliverability-best-practices)
3. [Code-Based Templates](#code-based-templates)
   - [Waitlist Welcome](#1-waitlist-welcome)
   - [Household Invitation](#2-household-invitation)
   - [Account Deletion Code](#3-account-deletion-code)
4. [Supabase Auth Templates](#supabase-auth-templates)
5. [Testing Checklist](#testing-checklist)

---

## Design System

Every Zero Hero email shares one header, one set of colors and one footer.

**Shared files:** `src/lib/api/emails/email-layout.tsx` (app emails) and `supabase/functions/stripe-webhook/_templates/email-layout.tsx` (subscription emails). The two run in different places, so each has a copy; below the import line they must be identical, and `src/test/emailBranding.test.ts` fails if they differ. They export `EmailLayout` (page, letter, header, footer), `EmailButton`, `emailStyles`, `EMAIL_COLORS` and `EMAIL_HEADER`.

### Header

One full-width image of the teal band with the logo on it, not text or a small logo on a colored cell. Gmail's dark mode recolors a teal table cell to a washed-out teal and turns white text dark, but leaves images alone, so one band image looks the same in light and dark mode.

| Property | Value |
|----------|-------|
| File | `zero-hero-email-header.png` (1080x180) |
| Address | `https://zeroherobudget.com/__l5e/assets-v1/b35e580b-07d0-4a54-a5a0-6d82c19ce28f/zero-hero-email-header.png` |
| Shown at | 540x90, `width: 100%`, `height: auto`, `display: block`, no border, no padding around it |
| Cell behind it | `#0F726A` |
| Alt text | `Zero Hero`, styled white, bold, 24px, so it reads well with images blocked |

### Color Palette

| Token | Value | Usage |
|-------|-------|-------|
| Page | `#EEF3F3` | Background around the letter |
| Letter | `#ffffff` | The 540px letter |
| Brand (Teal) | `#0F726A` | Header cell, headings, buttons, links |
| Body Text | `#1A202C` | Primary content |
| Small Text | `#5B6573` | Secondary lines and the footer |
| Line | `#D9DEE3` | Thin dividers |
| Footer Background | `#F6F9F9` | Footer band |
| Danger (Red) | `#dc2626` | Headings on account deletion and payment failed only |

The earlier teal `#0D7377` is no longer used in any email.

### Typography

| Element | Size | Weight | Color |
|---------|------|--------|-------|
| Heading | 22px | Bold | `#0F726A`, left aligned |
| Body Text | 16px on a 25px line | Normal | `#1A202C`, left aligned |
| Small Text | 14px | Normal | `#5B6573` |
| Footer | 12px | Normal | `#5B6573`, centered |

**Font Stack:** `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`

### Layout

| Property | Value |
|----------|-------|
| Letter | 540px wide, centered, fluid on phones, square corners |
| Body padding | 40px top and bottom, 32px sides (the two founder letters keep 40px sides) |
| Button | `#0F726A`, white bold 16px text, 6px corners, 14px by 28px padding, left aligned |
| Links | `#0F726A` |
| Footer | `#F6F9F9` band, one centered line: `(c) {current year} Zero Hero. From balances due to a more balanced you.` with the copyright sign |

The Signup Welcome letter takes the header only and has no footer.

No italics, no em or en dashes and no emoji in the body of any email.

---

## Deliverability Best Practices

All templates adhere to these anti-spam guidelines:

### ✅ Required

- [x] **One band image as the header** - The full teal band with the logo is a single hosted image with alt text `Zero Hero` (see Design System). The earlier text-only header rule no longer holds: text on a teal cell is recolored by Gmail's dark mode, an image is not
- [x] **System fonts only** - No web fonts or @import
- [x] **Solid colors** - No gradients or complex backgrounds
- [x] **Transactional language** - Utility-focused, not promotional
- [x] **Alt text** - On every image, with width and height attributes
- [x] **Proper structure** - DOCTYPE, html, head, body tags

### ❌ Avoid

- [ ] Emojis in the body or header
- [ ] Marketing buzzwords ("exclusive", "free", "limited time")
- [ ] Image-only emails or high image-to-text ratio
- [ ] Excessive links or large attachments
- [ ] ALL CAPS text
- [ ] Red/orange warning colors (except deletion emails)

### Marketing Email Requirements

For non-transactional emails (waitlist, newsletters):

- [x] `List-Unsubscribe` header (RFC 8058)
- [x] `List-Unsubscribe-Post` header (one-click unsubscribe)
- [x] Physical address in footer (CAN-SPAM compliance)
- [x] Visible unsubscribe link

---

## Code-Based Templates

These templates are defined in code and rendered using React Email.

### 1. Waitlist Welcome

**Location:** `src/lib/api/emails/waitlist-welcome.tsx`

**Type:** Marketing (requires List-Unsubscribe)

| Property | Value |
|----------|-------|
| Subject | `You're on the Zero Hero waitlist` |
| Preview | `You're on the Zero Hero waitlist` |
| From | `Zero Hero <noreply@notifications.zeroherobudget.com>` |

**Headers (set in edge function):**
```typescript
headers: {
  'List-Unsubscribe': `<${unsubscribeUrl}>`,
  'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
}
```

**Template Notes:**
- Shared header, footer, teal heading and left aligned button
- The line about leaving the waitlist is small text at the end of the letter, so the footer stays one line

---

### 2. Household Invitation

**Location:** `src/lib/api/emails/household-invite.tsx` (not sent today; kept matching the shared design)

**Type:** Transactional

| Property | Value |
|----------|-------|
| Subject | `{inviterName} invited you to join {householdName} on Zero Hero` |
| Preview | Dynamic based on inviter/household |
| From | `Zero Hero <noreply@notifications.zeroherobudget.com>` |

**Props:**
```typescript
interface HouseholdInviteEmailProps {
  inviterName: string;
  householdName: string;
  inviteeEmail: string;
  role: string;
  inviteUrl: string;
}
```

**Template Notes:**
- Displays inviter name and household
- Shows assigned role (owner, admin, member, viewer)
- Contains "Accept Invitation" CTA button
- Expires after 7 days (said in small text after the divider, not in italics)
- Shared header, footer, teal heading and left aligned button

---

### 3. Account Deletion Code

**Location:** `src/lib/api/emails/deletion-code.tsx`

**Type:** Transactional (Security)

| Property | Value |
|----------|-------|
| Subject | `Zero Hero - Account Deletion Code` |
| Preview | `Your account deletion confirmation code` |
| From | `Zero Hero <noreply@notifications.zeroherobudget.com>` |

**Props:**
```typescript
interface DeletionCodeEmailProps {
  code: string;  // 6-digit verification code
}
```

**Special Styling:**
- Shared header band and footer
- **Red accent** (`#dc2626`) for the heading and the permanence warning
- Code displayed in large monospace font with letter-spacing
- Gray code box background (`#f3f4f6`)
- Expires in 10 minutes

**Template Notes:**
- Uses React Email component pattern (same as other templates)
- Rendered via `renderAsync` in edge function
- Includes plain text fallback for email clients

---

### 4. Subscription Welcome

**Location:** `supabase/functions/stripe-webhook/_templates/subscription-welcome.tsx`

**Type:** Transactional

| Property | Value |
|----------|-------|
| Subject | `Thank you for subscribing to Zero Hero!` |
| Preview | `Thank you for subscribing. Here's what happens next.` |
| From | `Zero Hero <noreply@notifications.zeroherobudget.com>` |
| Reply-To | `info@zeroherobudget.com` |
| Trigger | Stripe `checkout.session.completed` webhook |

**Props:**
- `email`: string - User's email address
- `firstName`: string or null - `profiles.first_name` looked up by the customer email; greeting falls back to `Hi there,`
- `planType`: `monthly` or `annual`
- `planDisplayName`: string - Plan name from the webhook
- `amount`: number - Plan amount in dollars
- `isTrialing`: boolean - Whether user is on trial
- `trialEndDate`: string or null - ISO date string for trial end; the trial end line is omitted when null
- `dashboardUrl`: string - Link to dashboard
- `portalUrl`: string - Link to account settings

**Wording:**

```
Hi {first name},

Thank you so much for subscribing to Zero Hero!
(trialing) Your 7-day free trial has started, and you can now link your bank accounts so your transactions sync on their own.
(active) Your subscription is active, and you can now link your bank accounts so your transactions sync on their own.

Your plan: {Monthly plan or Annual plan}, {$amount/month or $amount/year}
(trialing, with a trial end date) Your trial ends {date}. You can cancel anytime before then and you won't be charged.
(trialing) First charge: {amount} after your trial.

[Go to my dashboard]

If you ever have a question or an idea, reply to this email anytime. It comes straight to me.

Thank you!

[Founder sign-off]

Need to manage your subscription? Visit your account settings.
```

The letter uses the shared header band, button and footer, with 40px sides. It ends with the shared founder sign-off (see "Founder sign-off" below) and has no PS. The webhook sends an HTML version and a plain text version rendered from the same template; the plain text carries the name and title and leaves the images out.

**Styling Notes:**
- Shared header band, 40px sides
- Left aligned letter style, no emoji, no feature list
- Primary CTA: "Go to my dashboard" linking to dashboard
- Shared one-line footer

---

### 5. Trial Ending Reminder

**Location:** `supabase/functions/stripe-webhook/_templates/trial-ending-reminder.tsx`

**Type:** Transactional (Automated)

| Property | Value |
|----------|-------|
| Subject | `⏳ Your Zero Hero trial ends in {daysRemaining} days` |
| Preview | `Your Zero Hero trial ends in X days - continue your quest!` |
| From | `Zero Hero <noreply@notifications.zeroherobudget.com>` |
| Trigger | Daily cron job via `trial-reminder` edge function |

**Props:**
- `email`: string - User's email address
- `daysRemaining`: number - Days until trial expires
- `trialEndDate`: string - ISO date string for trial end
- `tierName`: string - Subscription tier name
- `amount`: number - Monthly amount in dollars
- `dashboardUrl`: string - Link to dashboard
- `portalUrl`: string - Link to account settings

**Styling Notes:**
- Amber/warning color scheme for urgency (`#d97706`)
- Hourglass emoji (⏳) for visual urgency
- Urgency box with amber left border
- Clear explanation of what happens next
- Cancel option prominently mentioned

---

### 6. Payment Failed

**Location:** `supabase/functions/stripe-webhook/_templates/payment-failed.tsx`

**Type:** Transactional

| Property | Value |
|----------|-------|
| Subject | `⚠️ Action needed: We couldn't process your payment` |
| Preview | `Action needed: We couldn't process your Zero Hero payment` |
| From | `Zero Hero <noreply@notifications.zeroherobudget.com>` |
| Trigger | Stripe `invoice.payment_failed` webhook |

**Props:**
- `email`: string - User's email address
- `tierName`: string - Subscription tier name
- `amount`: number - Monthly amount in dollars
- `nextRetryDate`: string (optional) - When payment will be retried
- `portalUrl`: string - Link to update payment method
- `supportEmail`: string - Support email address

**Styling Notes:**
- Shared header band and footer; red heading (`#dc2626`), left aligned
- Warning emoji in the subject line only, none in the body
- Reassurance reads: `Your data is safe. We're simply waiting for payment to restore full access.`
- Clear explanation of common failure reasons
- Reassuring tone about data safety
- Prominent CTA to update payment method
- Grace period note in amber box

---

### 7. Subscription Canceled

**Location:** `supabase/functions/stripe-webhook/_templates/subscription-canceled.tsx`

**Type:** Transactional

| Property | Value |
|----------|-------|
| Subject | `👋 Your Quest is Paused - We'll Miss You!` |
| Preview | `Thank you for being part of Zero Hero. Your quest is paused, but we'll be here when you're ready to continue.` |
| From | `Zero Hero <noreply@notifications.zeroherobudget.com>` |
| Trigger | Stripe `customer.subscription.deleted` webhook |

**Props:**
- `email`: string - User's email address
- `tierName`: string - Previous subscription tier name
- `accessEndDate`: string - ISO date when access ends
- `pricingUrl`: string - Link to pricing page to resubscribe
- `supportEmail`: string - Support email address

**Styling Notes:**
- Shared header band and footer; teal heading, left aligned, no emoji in the body
- Thanks paragraph reads: `Thank you for trusting us with your {plan name}. We hope Zero Hero helped you make progress on your debt.`
- Teal info box with access end date and data reassurance
- Amber "welcome back" box encouraging return
- No guilt-tripping - respectful, warm tone
- CTA: "Resubscribe" linking to pricing page
- Support contact for feedback

---

### 8. Signup Welcome

**Location:** `src/lib/api/emails/signup-welcome.tsx`

**Type:** Transactional (personal note, sent once per new account)

| Property | Value |
|----------|-------|
| Subject | `Welcome to Zero Hero!` |
| From | `Gina from Zero Hero <gina@notifications.zeroherobudget.com>` |
| Reply-To | `info@zeroherobudget.com` |
| Trigger | The app calls `send-signup-welcome` once a confirmed user has a signed-in session |
| Log type | `signup_welcome` |

**Send rules:**
- The function reads the user id and email from the caller's token, never from the request body.
- It claims the send by setting `profiles.welcome_email_sent_at` only where it is still empty; if nothing is claimed it returns 200 and sends nothing, so repeat calls never duplicate the email.
- If the send fails, `welcome_email_sent_at` is cleared so a later call can retry.
- Profiles that existed before this email was added were marked as already sent and never receive it.

**Wording (html and plain text versions are built from the same text):**

```
Hi {first name},

Thank you so much for signing up for Zero Hero! I'm Gina, and I built it after we paid off more than $75K in debt. It took us four years, and I wish we'd had something like this back then.

If you ever have a question, an idea, or just want to tell me how your plan is going, reply to this email anytime. It comes straight to me and I read every one.

Thank you!

[Founder sign-off]

PS: Zero Hero will never email you to ask for your password.
```

The plain text version ends:

```
Thank you!

Gina Bartley
Founder, Zero Hero

PS: Zero Hero will never email you to ask for your password.
```

**Design (a letter from the founder, built with tables and inline styles):**
- Page background `#EEF3F3`; white letter 540px wide, centered, fluid on phones, 40px side padding.
- The shared header band image (see Design System). No footer.
- Body text 16px on a 25px line, color `#1A202C`, system sans-serif stack, left aligned.
- After the sign-off: a thin light gray line, then the PS in 14px text.

Greeting is `Hi {first_name},` when `profiles.first_name` is non-empty after trimming, otherwise `Hi there,`.

**Styling Notes:**
- Founder letter: shared header band, no buttons, no footer
- System font, 16px, left aligned

---

## Supabase Auth Templates

The four Supabase account emails are not in this repository. **The live versions are kept in the Supabase dashboard** under **Authentication → Email Templates**, and that is the only place to read or change them. The HTML that used to be copied here was removed because it could fall out of date with the dashboard.

They follow the same Design System as the emails above (band image header, colors, button, one-line footer).

| Email | Subject | Dashboard location |
|-------|---------|--------------------|
| 1. Confirm Signup | `Confirm your Zero Hero account` | Authentication → Email Templates → Confirm signup |
| 2. Reset Password | `Zero Hero - Reset your password` | Authentication → Email Templates → Reset password |
| 3. Magic Link | `Your Zero Hero sign-in link` | Authentication → Email Templates → Magic link |
| 4. Change Email Address | `Confirm your new email address` | Authentication → Email Templates → Change email address |

The subjects above are as last recorded here; the dashboard is the source of truth.

---

## Testing Checklist

Before deploying email template changes, verify across these clients:

### Desktop Clients
- [ ] Gmail (web) - Check Primary vs Promotions tab
- [ ] Outlook (desktop & web)
- [ ] Apple Mail
- [ ] Yahoo Mail

### Mobile Clients
- [ ] iOS Mail app
- [ ] Gmail app (iOS & Android)
- [ ] Outlook app

### Spam Testing Tools
- [ ] [Mail Tester](https://www.mail-tester.com/) - Score should be 9+/10
- [ ] [Litmus](https://www.litmus.com/) - Preview across 90+ clients
- [ ] Send test to personal Gmail account

### Validation Checks
- [ ] All links work correctly
- [ ] Button is tappable on mobile (min 44px height)
- [ ] Text is readable without images loaded
- [ ] Footer displays correctly
- [ ] No broken layouts at 320px width

---

## Founder sign-off

Shared by the Signup Welcome and Subscription Welcome emails, left aligned, in this order:

1. `Gina Bartley` in bold
2. `Founder, Zero Hero` on the next line, regular weight
3. Signature image at 220x78, alt `Gina Bartley's signature`
4. Photo at 150x150, alt `Photo of Gina Bartley` (the circle is in the image file, not a rounded corner style)

**Files:** `src/lib/api/emails/founder-signoff.tsx` (app) and `supabase/functions/stripe-webhook/_templates/founder-signoff.tsx` (webhook). The two run in different places, so each has a copy; below the import line they must be identical, and `src/test/founderLetterEmails.test.ts` fails if they differ.

**Images:** hosted as Lovable assets (pointers in `src/assets/email/`) and referenced by full, permanent addresses with no token:

| Image | Shown at | Address |
|-------|----------|---------|
| Signature (`gina-signature-v2.png`, 660x234, transparent, teal ink) | 220x78 | `https://zeroherobudget.com/__l5e/assets-v1/9568bd51-e546-42fa-992d-62cbdc3a8131/gina-signature-v2.png` |
| Photo (`gina-founder-photo-v2.png`, 300x300) | 150x150 | `https://zeroherobudget.com/__l5e/assets-v1/4c6c112b-8ae7-4481-bc6d-0f7f0ad00705/gina-founder-photo-v2.png` |

No longer used in new emails, but emails already sent still point at them, so keep them hosted:

| Image | Address |
|-------|---------|
| Logo (`zero-hero-email-logo.png`), replaced by the header band image | `https://zeroherobudget.com/__l5e/assets-v1/2277f21e-2c7c-4b98-99ff-669c05b7a5de/zero-hero-email-logo.png` |
| Signature (`gina-signature.png`, white background, which showed as a white box in dark mode) | `https://zeroherobudget.com/__l5e/assets-v1/14f46e73-7acc-49aa-ad88-ab9046655c49/gina-signature.png` |

Emails already sent keep pointing at their image addresses, so never delete any of these assets, the header band included. To change an image, add a new asset and update both sign-off copies.

Every image has width and height attributes, `display: block` and no border. The name and title are real text, so the letter reads well with images blocked. No italics, no em or en dashes, no emoji.

---

## Changelog

| Date | Change | Author |
|------|--------|--------|
| 2026-01-18 | Initial documentation created | AI |
| 2026-12-16 | Added Signup Welcome; reworded Subscription Welcome | AI |
| 2026-12-30 | Signup Welcome restyled as a founder letter with a PS; shared founder sign-off added to both welcome emails; Subscription Welcome also sent as plain text | AI |

| 2026-12-30 | One shared header band image, colors and footer for all seven code emails; new transparent signature; wording changes in Payment Failed and Subscription Canceled; Supabase account emails now documented as kept in the dashboard | AI |

---

*Last updated: December 2026*
