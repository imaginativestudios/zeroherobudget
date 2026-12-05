CREATE OR REPLACE FUNCTION public.claim_beta_invite_use(p_invite_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_id uuid;
BEGIN
  UPDATE public.beta_invite_codes
     SET used_count = used_count + 1
   WHERE id = p_invite_id AND active
     AND (expires_at IS NULL OR expires_at > now())
     AND (max_uses IS NULL OR used_count < max_uses)
  RETURNING id INTO v_id;
  RETURN v_id IS NOT NULL;
END; $$;
REVOKE EXECUTE ON FUNCTION public.claim_beta_invite_use(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_beta_invite_use(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
  AND (
    _user_id = auth.uid()
    OR auth.uid() IS NULL
    OR EXISTS (SELECT 1 FROM public.user_roles a WHERE a.user_id = auth.uid() AND a.role = 'admin')
  )
$$;