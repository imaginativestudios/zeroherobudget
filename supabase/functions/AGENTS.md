## Signup welcome email
- `send-signup-welcome` identifies the caller from the token and claims `profiles.welcome_email_sent_at` (server-only column) before sending, releasing it on failure, so client calls can repeat without duplicate mail.

## Email-matched Stripe customers
- Any function that finds a Stripe customer by email takes the address from `confirmedEmail` in `_shared/verifiedEmail.ts`; an unconfirmed address can belong to someone else, so it must never unlock billing or paid access.
