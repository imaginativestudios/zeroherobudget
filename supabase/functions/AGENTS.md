## Signup welcome email
- The welcome email handler (now `src/lib/api/sendSignupWelcome.server.ts`) identifies the caller from the token and claims `profiles.welcome_email_sent_at` (server-only column) before sending, releasing it on failure, so client calls can repeat without duplicate mail.

## Email-matched Stripe customers
- Any function or app endpoint that finds a Stripe customer by email takes the address from `confirmedEmail` (`_shared/verifiedEmail.ts`, `src/lib/api/verifiedEmail.ts`); an unconfirmed address can belong to someone else, so it must never unlock billing or paid access.
