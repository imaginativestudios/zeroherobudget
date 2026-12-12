ALTER POLICY "Admins can delete roles" ON public.user_roles
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id <> auth.uid());

-- Regression checks use temporary role assignments in a rolled-back block.
DO $test$
DECLARE
  administrator_id uuid;
  other_user_id uuid;
  removed_count integer;
BEGIN
  SELECT id INTO administrator_id FROM public.profiles ORDER BY id LIMIT 1;
  SELECT id INTO other_user_id FROM public.profiles WHERE id <> administrator_id ORDER BY id LIMIT 1;
  IF administrator_id IS NULL OR other_user_id IS NULL THEN
    RAISE EXCEPTION 'Two profiles are required for role-policy regression checks';
  END IF;
  BEGIN
    INSERT INTO public.user_roles (user_id, role) VALUES (administrator_id, 'admin'), (other_user_id, 'moderator') ON CONFLICT (user_id, role) DO NOTHING;
    PERFORM set_config('request.jwt.claim.sub', administrator_id::text, true);
    PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', administrator_id, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    DELETE FROM public.user_roles WHERE user_id = administrator_id AND role = 'admin';
    GET DIAGNOSTICS removed_count = ROW_COUNT;
    IF removed_count <> 0 THEN
      RAISE EXCEPTION 'Administrator self-removal must be denied';
    END IF;
    DELETE FROM public.user_roles WHERE user_id = other_user_id AND role = 'moderator';
    GET DIAGNOSTICS removed_count = ROW_COUNT;
    IF removed_count <> 1 THEN
      RAISE EXCEPTION 'Administrators must retain management of other users roles';
    END IF;
    RESET ROLE;
    RAISE SQLSTATE 'Z0001' USING MESSAGE = 'Role-policy checks passed; roll back test assignments';
  EXCEPTION WHEN SQLSTATE 'Z0001' THEN
    NULL;
  END;
END;
$test$;