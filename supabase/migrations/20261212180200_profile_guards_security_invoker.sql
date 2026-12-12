-- Make the profiles guard triggers actually guard.
--
-- prevent_profile_subscription_field_changes() (BEFORE UPDATE) and
-- force_profile_privileged_defaults_on_insert() (BEFORE INSERT) both let a
-- trusted caller through with:
--
--   current_user IN ('postgres', 'supabase_admin', 'service_role')
--
-- but both were declared SECURITY DEFINER. Inside a SECURITY DEFINER function
-- current_user is the function's owner (postgres), never the caller, so that
-- test was true for everyone and both guards returned NEW untouched. A
-- signed-in user could PATCH their own profiles row to beta_access = true
-- (bank linking without paying) through the "Users can update their own
-- profile" policy.
--
-- SECURITY INVOKER makes current_user the role that ran the statement:
--   authenticated  -> browser / user JWT          -> guarded
--   service_role   -> stripe-webhook, redeem-beta-code, delete-account -> trusted
--   postgres       -> handle_new_user() (itself SECURITY DEFINER), SQL editor -> trusted
-- Neither guard reads a table the caller cannot already see, and has_role() is
-- SECURITY DEFINER, so nothing else needs extra privileges.
--
-- Do not change these back to SECURITY DEFINER.

CREATE OR REPLACE FUNCTION public.prevent_profile_subscription_field_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
BEGIN
  IF current_setting('request.jwt.claim.role', true) = 'service_role'
     OR current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;

  IF NEW.stripe_customer_id IS DISTINCT FROM OLD.stripe_customer_id
     OR NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier
     OR NEW.subscription_status IS DISTINCT FROM OLD.subscription_status
     OR NEW.subscription_amount IS DISTINCT FROM OLD.subscription_amount
     OR NEW.subscription_end IS DISTINCT FROM OLD.subscription_end THEN
    RAISE EXCEPTION 'Subscription and billing fields cannot be modified by users';
  END IF;

  IF NEW.beta_access IS DISTINCT FROM OLD.beta_access THEN
    RAISE EXCEPTION 'Beta access cannot be modified by users';
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.force_profile_privileged_defaults_on_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
BEGIN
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
