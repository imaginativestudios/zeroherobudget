-- Expired, never-confirmed waitlist signups are removed by a scheduled job that
-- runs inside the database, so no public request can trigger the deletion.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'waitlist-expired-pending-cleanup') THEN
    PERFORM cron.unschedule('waitlist-expired-pending-cleanup');
  END IF;
  PERFORM cron.schedule(
    'waitlist-expired-pending-cleanup',
    '15 8 * * *',
    'DELETE FROM public.waitlist_signups WHERE confirmed_at IS NULL AND confirmation_expires_at < now()'
  );
END $$;