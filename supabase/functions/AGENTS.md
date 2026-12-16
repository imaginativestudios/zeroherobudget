## Signup welcome email
- `send-signup-welcome` identifies the caller from the token and claims `profiles.welcome_email_sent_at` (server-only column) before sending, releasing it on failure, so client calls can repeat without duplicate mail.
