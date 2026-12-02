-- Zero Hero -- close the self-grantable paid-access path on public.profiles
-- Prepared 2026-11-28 for the Dec 1 launch. Apply in the Supabase dashboard
-- SQL editor (project ukpejgrghpewwdfztryg), NOT via `supabase db push`:
-- Lovable owns this project's migration history.
--
-- IMPORTANT: this script contains DROP, so the SQL editor will raise a confirm
-- modal. You must confirm it. Dismissing the modal silently runs NOTHING --
-- that has happened on this project before. Run the verification block at the
-- bottom afterwards and check the results; do not assume it applied.
--
-- ---------------------------------------------------------------------------
-- THE PROBLEM
--
-- Bank linking (a paid feature) is gated server-side by hasBankLinkingAccess()
-- in supabase/functions/_shared/bankAccess.ts, which returns true as soon as
-- profiles.beta_access is true -- before Stripe is ever consulted.
--
-- beta_access is guarded by prevent_profile_subscription_field_changes(), but
-- its trigger is BEFORE UPDATE ONLY (migration 20260512203853). Meanwhile
-- profiles carries two owner-scoped policies:
--
--   "Users can insert their own profile"  FOR INSERT TO authenticated
--                                         WITH CHECK (auth.uid() = id)
--   "Users can delete their own profile"  FOR DELETE TO authenticated
--                                         USING (auth.uid() = id)
--
-- So any signed-in free user can DELETE their own profiles row and re-INSERT it
-- with beta_access = true. The UPDATE trigger never fires, and they have
-- granted themselves the paid feature. The Nov 20 "beta access lock"
-- (20261120171013) added the beta_access check inside that UPDATE-only trigger,
-- which closed one of the two paths.
--
-- Nothing in the application needs these policies: profiles rows are created by
-- the handle_new_user() SECURITY DEFINER trigger on auth.users, and deleted by
-- the delete-account edge function using the service role. Both bypass RLS.
-- Grep confirms no client-side insert or delete of profiles anywhere in src/.
-- ---------------------------------------------------------------------------

BEGIN;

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

COMMIT;

-- ---------------------------------------------------------------------------
-- VERIFICATION -- run this and read the results. All three must hold.
-- ---------------------------------------------------------------------------

-- (a) Expect ZERO rows. Any row means a self-INSERT or self-DELETE policy
--     still exists and the escalation path is still open.
SELECT policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename  = 'profiles'
  AND cmd IN ('INSERT', 'DELETE')
  AND 'authenticated' = ANY (roles);

-- (b) Expect exactly TWO rows: the pre-existing UPDATE guard and the new
--     INSERT guard.
SELECT tgname,
       CASE WHEN (tgtype & 4)  > 0 THEN 'INSERT'
            WHEN (tgtype & 16) > 0 THEN 'UPDATE'
       END AS fires_on,
       CASE WHEN (tgtype & 2) > 0 THEN 'BEFORE' ELSE 'AFTER' END AS timing
FROM pg_trigger
WHERE tgrelid = 'public.profiles'::regclass
  AND NOT tgisinternal
  AND tgname IN ('guard_profile_subscription_fields',
                 'guard_profile_privileged_fields_insert');

-- (c) Expect ZERO rows: nobody should hold beta_access without having been
--     granted it deliberately. Review anyone listed here against your beta
--     list and the redeem_beta_code audit trail before launch -- a row here
--     may be a user who already exploited the path above.
SELECT id, email, beta_access, subscription_status, created_at
FROM public.profiles
WHERE beta_access = true
ORDER BY created_at DESC;
