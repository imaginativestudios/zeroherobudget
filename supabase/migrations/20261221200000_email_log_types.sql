-- Let the email log record every type in _shared/emailLogger.ts.
ALTER TABLE public.email_logs
  DROP CONSTRAINT IF EXISTS email_logs_email_type_check,
  ADD CONSTRAINT email_logs_email_type_check CHECK (email_type IN (
    'waitlist_welcome',
    'household_invite',
    'deletion_code',
    'subscription_welcome',
    'trial_ending_reminder',
    'payment_failed',
    'subscription_canceled',
    'signup_welcome'
  ));
