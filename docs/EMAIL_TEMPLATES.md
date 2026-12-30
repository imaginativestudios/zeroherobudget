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
   - [Confirm Signup](#1-confirm-signup)
   - [Reset Password](#2-reset-password)
   - [Magic Link](#3-magic-link)
   - [Change Email Address](#4-change-email-address)
5. [Testing Checklist](#testing-checklist)

---

## Design System

All emails follow a deliverability-optimized design system.

### Color Palette

| Token | Value | Usage |
|-------|-------|-------|
| Primary (Teal) | `#0D7377` | Header background, buttons, links |
| White | `#ffffff` | Header text, button text |
| Body Text | `#333333` | Primary content |
| Secondary Text | `#6B7280` | Muted content, footers |
| Light Gray | `#e5e7eb` | Borders, dividers |
| Footer Background | `#f9fafb` | Footer section |
| Danger (Red) | `#dc2626` | Warning/deletion context only |

### Typography

| Element | Font | Size | Weight |
|---------|------|------|--------|
| Header Title | System Sans | 28px | Bold |
| Body Text | System Sans | 16px | Normal |
| Secondary/Footer | System Sans | 14px | Normal |
| Small Text | System Sans | 12px | Normal |

**Font Stack:** `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`

### Layout

| Property | Value |
|----------|-------|
| Max Width | 600px |
| Container Padding | 0 (no side gaps) |
| Section Padding | 32px horizontal, 24-32px vertical |
| Border Radius | 0 (email client compatibility) |

### Shared Styles Reference

```css
/* Container */
.container {
  max-width: 600px;
  margin: 0 auto;
  background-color: #ffffff;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

/* Header */
.header {
  background-color: #0D7377;
  padding: 32px;
  text-align: center;
}

.header-title {
  color: #ffffff;
  font-size: 28px;
  font-weight: bold;
  margin: 0;
}

/* Content */
.content {
  padding: 32px;
}

.paragraph {
  color: #333333;
  font-size: 16px;
  line-height: 1.6;
  margin: 0 0 16px 0;
}

/* Button */
.button {
  display: inline-block;
  background-color: #0D7377;
  color: #ffffff;
  padding: 14px 28px;
  text-decoration: none;
  font-weight: 600;
  font-size: 16px;
}

/* Footer */
.footer {
  background-color: #f9fafb;
  padding: 24px 32px;
  text-align: center;
  border-top: 1px solid #e5e7eb;
}

.footer-text {
  color: #6B7280;
  font-size: 14px;
  margin: 0;
}
```

---

## Deliverability Best Practices

All templates adhere to these anti-spam guidelines:

### ✅ Required

- [x] **Text-only headers** - No images in header (use `<h1>Zero Hero</h1>`)
- [x] **System fonts only** - No web fonts or @import
- [x] **Solid colors** - No gradients or complex backgrounds
- [x] **Transactional language** - Utility-focused, not promotional
- [x] **Alt text** - On any images (if used)
- [x] **Proper structure** - DOCTYPE, html, head, body tags

### ❌ Avoid

- [ ] Emojis in subject lines or headers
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

**Location:** `supabase/functions/subscribe-waitlist/_templates/waitlist-welcome.tsx`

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
- Uses React Email components (`Html`, `Head`, `Body`, etc.)
- Includes unsubscribe link in footer
- Rendered via `renderAsync()` from `@react-email/components`

---

### 2. Household Invitation

**Location:** `supabase/functions/send-invitation/_templates/household-invite.tsx`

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
- Expires after 7 days (mentioned in footer)

---

### 3. Account Deletion Code

**Location:** `supabase/functions/send-deletion-code/_templates/deletion-code.tsx`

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
- Teal header (`#0D7377`) for brand consistency
- **Red accent** (`#dc2626`) for warning title and permanence warning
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

The header, button, account settings line and footer are unchanged. The letter ends with the shared founder sign-off (see "Founder sign-off" below) and has no PS. The webhook sends an HTML version and a plain text version rendered from the same template; the plain text carries the name and title and leaves the images out.

**Styling Notes:**
- Teal header (`#0D7377`) for brand consistency
- Left aligned letter style, no emoji, no feature list
- Primary CTA: "Go to my dashboard" linking to dashboard
- Footer tagline in normal (not italic) text: `From balances due to a more balanced you.`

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
- Red accent color for alert (`#dc2626`)
- Warning emoji (⚠️) in subject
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
- Wave emoji (👋) for friendly farewell
- Teal info box with access end date and data reassurance
- Amber "welcome back" box encouraging return
- No guilt-tripping - respectful, warm tone
- CTA: "Start a New Quest" linking to pricing page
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
- Top band `#0F726A`, 90px tall, logo centered at 230x40 with alt `Zero Hero` (alt text styled white, bold, 24px for when images are blocked).
- Body text 16px on a 25px line, color `#1A202C`, system sans-serif stack, left aligned.
- After the sign-off: a thin light gray line, then the PS in 14px text.

Greeting is `Hi {first_name},` when `profiles.first_name` is non-empty after trimming, otherwise `Hi there,`.

**Styling Notes:**
- Plain personal email: no header banner, no buttons, no images
- System font, 16px, left aligned

---

## Supabase Auth Templates

These templates are configured in the Supabase Dashboard under **Authentication → Email Templates**.

Copy the full HTML into each template field.

---

### 1. Confirm Signup

**Subject:** `Confirm your Zero Hero account`

**Dashboard Location:** Authentication → Email Templates → Confirm signup

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Confirm your email</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <!-- Preview text -->
  <div style="display: none; max-height: 0; overflow: hidden;">
    Confirm your email to get started with Zero Hero
    &nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>
  
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff;">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #0D7377; padding: 32px; text-align: center;">
              <h1 style="color: #ffffff; font-size: 28px; font-weight: bold; margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Zero Hero
              </h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 32px;">
              <h2 style="color: #333333; font-size: 24px; font-weight: 600; margin: 0 0 16px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Confirm your email address
              </h2>
              <p style="color: #333333; font-size: 16px; line-height: 1.6; margin: 0 0 24px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Thanks for signing up for Zero Hero. Please confirm your email address by clicking the button below.
              </p>
              
              <!-- Button -->
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 0 0 24px 0;">
                <tr>
                  <td style="background-color: #0D7377;">
                    <a href="{{ .ConfirmationURL }}" target="_blank" style="display: inline-block; padding: 14px 28px; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                      Confirm Email Address
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="color: #6B7280; font-size: 14px; line-height: 1.6; margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                If you didn't create an account with Zero Hero, you can safely ignore this email.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 24px 32px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="color: #6B7280; font-size: 14px; margin: 0 0 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Zero Hero - Your path to financial freedom
              </p>
              <p style="color: #9CA3AF; font-size: 12px; margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                This is an automated message. Please do not reply.
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

### 2. Reset Password

**Subject:** `Zero Hero - Reset your password`

**Dashboard Location:** Authentication → Email Templates → Reset password

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Reset your password</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <!-- Preview text -->
  <div style="display: none; max-height: 0; overflow: hidden;">
    Reset your Zero Hero password
    &nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>
  
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff;">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #0D7377; padding: 32px; text-align: center;">
              <h1 style="color: #ffffff; font-size: 28px; font-weight: bold; margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Zero Hero
              </h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 32px;">
              <h2 style="color: #333333; font-size: 24px; font-weight: 600; margin: 0 0 16px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Reset your password
              </h2>
              <p style="color: #333333; font-size: 16px; line-height: 1.6; margin: 0 0 24px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                We received a request to reset your password. Click the button below to choose a new password.
              </p>
              
              <!-- Button -->
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 0 0 24px 0;">
                <tr>
                  <td style="background-color: #0D7377;">
                    <a href="{{ .ConfirmationURL }}" target="_blank" style="display: inline-block; padding: 14px 28px; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                      Reset Password
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="color: #6B7280; font-size: 14px; line-height: 1.6; margin: 0 0 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                This link will expire in 24 hours.
              </p>
              <p style="color: #6B7280; font-size: 14px; line-height: 1.6; margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                If you didn't request a password reset, you can safely ignore this email.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 24px 32px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="color: #6B7280; font-size: 14px; margin: 0 0 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Zero Hero - Your path to financial freedom
              </p>
              <p style="color: #9CA3AF; font-size: 12px; margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                This is an automated message. Please do not reply.
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

### 3. Magic Link

**Subject:** `Your Zero Hero sign-in link`

**Dashboard Location:** Authentication → Email Templates → Magic link

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Sign in to Zero Hero</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <!-- Preview text -->
  <div style="display: none; max-height: 0; overflow: hidden;">
    Sign in to Zero Hero
    &nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>
  
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff;">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #0D7377; padding: 32px; text-align: center;">
              <h1 style="color: #ffffff; font-size: 28px; font-weight: bold; margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Zero Hero
              </h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 32px;">
              <h2 style="color: #333333; font-size: 24px; font-weight: 600; margin: 0 0 16px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Sign in to your account
              </h2>
              <p style="color: #333333; font-size: 16px; line-height: 1.6; margin: 0 0 24px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Click the button below to sign in to your Zero Hero account. No password needed.
              </p>
              
              <!-- Button -->
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 0 0 24px 0;">
                <tr>
                  <td style="background-color: #0D7377;">
                    <a href="{{ .ConfirmationURL }}" target="_blank" style="display: inline-block; padding: 14px 28px; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                      Sign In
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="color: #6B7280; font-size: 14px; line-height: 1.6; margin: 0 0 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                This link will expire in 1 hour.
              </p>
              <p style="color: #6B7280; font-size: 14px; line-height: 1.6; margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                If you didn't request this link, you can safely ignore this email.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 24px 32px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="color: #6B7280; font-size: 14px; margin: 0 0 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Zero Hero - Your path to financial freedom
              </p>
              <p style="color: #9CA3AF; font-size: 12px; margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                This is an automated message. Please do not reply.
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

### 4. Change Email Address

**Subject:** `Confirm your new email address`

**Dashboard Location:** Authentication → Email Templates → Change email address

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Confirm email change</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <!-- Preview text -->
  <div style="display: none; max-height: 0; overflow: hidden;">
    Confirm your email address change for Zero Hero
    &nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>
  
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff;">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #0D7377; padding: 32px; text-align: center;">
              <h1 style="color: #ffffff; font-size: 28px; font-weight: bold; margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Zero Hero
              </h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 32px;">
              <h2 style="color: #333333; font-size: 24px; font-weight: 600; margin: 0 0 16px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Confirm your new email
              </h2>
              <p style="color: #333333; font-size: 16px; line-height: 1.6; margin: 0 0 24px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                You requested to change your email address. Click the button below to confirm this change.
              </p>
              
              <!-- Button -->
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 0 0 24px 0;">
                <tr>
                  <td style="background-color: #0D7377;">
                    <a href="{{ .ConfirmationURL }}" target="_blank" style="display: inline-block; padding: 14px 28px; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                      Confirm New Email
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="color: #6B7280; font-size: 14px; line-height: 1.6; margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                If you didn't request this change, please contact support immediately.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 24px 32px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="color: #6B7280; font-size: 14px; margin: 0 0 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                Zero Hero - Your path to financial freedom
              </p>
              <p style="color: #9CA3AF; font-size: 12px; margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                This is an automated message. Please do not reply.
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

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
| Logo (`zero-hero-email-logo.png`, 460x80) | 230x40 | `https://zeroherobudget.com/__l5e/assets-v1/2277f21e-2c7c-4b98-99ff-669c05b7a5de/zero-hero-email-logo.png` |
| Signature (`gina-signature.png`, 440x156) | 220x78 | `https://zeroherobudget.com/__l5e/assets-v1/14f46e73-7acc-49aa-ad88-ab9046655c49/gina-signature.png` |
| Photo (`gina-founder-photo-v2.png`, 300x300) | 150x150 | `https://zeroherobudget.com/__l5e/assets-v1/4c6c112b-8ae7-4481-bc6d-0f7f0ad00705/gina-founder-photo-v2.png` |

Emails already sent keep pointing at these addresses, so never delete these assets. To change an image, add a new asset and update both sign-off copies.

Every image has width and height attributes, `display: block` and no border. The name and title are real text, so the letter reads well with images blocked. No italics, no em or en dashes, no emoji.

---

## Changelog

| Date | Change | Author |
|------|--------|--------|
| 2026-01-18 | Initial documentation created | AI |
| 2026-12-16 | Added Signup Welcome; reworded Subscription Welcome | AI |
| 2026-12-30 | Signup Welcome restyled as a founder letter with a PS; shared founder sign-off added to both welcome emails; Subscription Welcome also sent as plain text | AI |

---

*Last updated: January 2026*
