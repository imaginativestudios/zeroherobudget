-- 1. Signed-out visitors: no privileges on private tables (no policy grants anon any row).
REVOKE ALL ON
  public.accounts,
  public.beta_invite_codes,
  public.debts,
  public.email_logs,
  public.expenses,
  public.household_members,
  public.households,
  public.subscription_matches,
  public.subscriptions,
  public.transaction_categorization_history,
  public.transactions,
  public.user_roles,
  public.user_settings
FROM anon;

-- 2. Household functions: signed-in users only.
REVOKE EXECUTE ON FUNCTION public.accept_invitation(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.create_default_household() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_household_member_profiles(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_invitation(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_default_household() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_household_member_profiles(uuid) TO authenticated, service_role;

-- 3. Trigger-only functions: never callable directly. Triggers do not need EXECUTE at fire time.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.hash_invitation_token() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;

-- 4. Self-check: the updated_at trigger must still fire for a signed-in user.
DO $$
DECLARE stamped timestamptz;
BEGIN
  CREATE TEMP TABLE _zh_trigger_check (id int, updated_at timestamptz) ON COMMIT DROP;
  CREATE TRIGGER _zh_trigger_check_updated BEFORE UPDATE ON _zh_trigger_check
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  INSERT INTO _zh_trigger_check VALUES (1, 'epoch');
  GRANT ALL ON _zh_trigger_check TO authenticated;
  SET LOCAL ROLE authenticated;
  UPDATE _zh_trigger_check SET id = 2;
  RESET ROLE;
  SELECT updated_at INTO stamped FROM _zh_trigger_check;
  IF stamped = 'epoch'::timestamptz THEN
    RAISE EXCEPTION 'updated_at trigger did not fire for authenticated';
  END IF;
END $$;