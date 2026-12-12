-- Records in migration history the profiles privilege fix that was applied by
-- hand from docs/review/2026-11-28-profiles-privilege-fix.sql (confirmed live
-- on 2026-12-12: the self-insert/self-delete policies are gone and
-- guard_profile_privileged_fields_insert exists). Every statement is
-- idempotent, so running this against the live database changes nothing; it
-- exists so a database rebuilt from migrations does not reopen the hole where
-- a signed-in user deletes and re-inserts their profile with beta_access = true.
-- Profiles rows are created by handle_new_user() and deleted by the
-- delete-account function with the service role; neither needs these policies.

-- 1. Remove the two unused policies that make the escalation possible.
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can delete their own profile" ON public.profiles;

-- 2. Defence in depth: even if an INSERT path is ever reintroduced, a
--    non-privileged caller cannot set the privileged columns. Rather than
--    raising (which would break legitimate signup if the trigger path changed),
--    this forces the columns to their safe values.
CREATE OR REPLACE FUNCTION public.force_profile_privileged_defaults_on_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Service role and superuser paths (handle_new_user, delete-account, the
  -- Stripe webhook) are trusted and pass through untouched.
  IF current_setting('request.jwt.claim.role', true) = 'service_role'
     OR current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;

  IF NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.beta_access := false;
    NEW.stripe_customer_id := NULL;
    NEW.subscription_tier := NULL;
    NEW.subscription_status := NULL;
    NEW.subscription_amount := NULL;
    NEW.subscription_end := NULL;
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS guard_profile_privileged_fields_insert ON public.profiles;
CREATE TRIGGER guard_profile_privileged_fields_insert
BEFORE INSERT ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.force_profile_privileged_defaults_on_insert();
