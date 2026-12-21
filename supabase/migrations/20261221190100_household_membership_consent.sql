-- People join a household only by accepting an invitation sent to their
-- verified sign-in email, and only owners can change or remove an owner.

-- 1. Invitation functions. pgcrypto lives in the extensions schema, so its
--    functions are called by full name.
CREATE OR REPLACE FUNCTION public.hash_invitation_token()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- token_hash is always derived here, never taken from the caller.
  IF NEW.token IS NOT NULL THEN
    NEW.token_hash := extensions.crypt(NEW.token, extensions.gen_salt('bf'));
    NEW.token := NULL;
  ELSE
    NEW.token_hash := NULL;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.accept_invitation(invitation_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  invitation_record RECORD;
  current_user_email TEXT;
BEGIN
  SELECT * INTO invitation_record
  FROM public.household_invitations
  WHERE token_hash = extensions.crypt(invitation_token, token_hash)
    AND status = 'pending'
    AND expires_at > NOW()
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Invalid or expired invitation');
  END IF;

  -- The confirmed sign-in email, not the copy in profiles.
  SELECT email INTO current_user_email
  FROM auth.users
  WHERE id = auth.uid()
    AND email_confirmed_at IS NOT NULL;

  IF current_user_email IS NULL THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Verified email not found');
  END IF;

  IF LOWER(current_user_email) IS DISTINCT FROM LOWER(invitation_record.email) THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'This invitation was sent to a different email address');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.household_members
    WHERE household_id = invitation_record.household_id
      AND profile_id = auth.uid()
  ) THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Already a member of this household');
  END IF;

  INSERT INTO public.household_members (household_id, profile_id, role)
  VALUES (invitation_record.household_id, auth.uid(), invitation_record.role);

  UPDATE public.household_invitations
  SET status = 'accepted', accepted_at = NOW()
  WHERE id = invitation_record.id;

  RETURN jsonb_build_object('success', TRUE, 'household_id', invitation_record.household_id);
END;
$function$;

-- 2. No direct inserts. accept_invitation() and create_default_household() are
--    SECURITY DEFINER, so they still work.
DROP POLICY IF EXISTS "Owners and admins can add members" ON public.household_members;
REVOKE INSERT ON public.household_members FROM authenticated;

-- 3. On an existing row, role is the only column a user may change.
REVOKE UPDATE ON public.household_members FROM authenticated;
GRANT UPDATE (role) ON public.household_members TO authenticated;

-- 4. Admins manage everyone except owners.
DROP POLICY IF EXISTS "Owners and admins can update members" ON public.household_members;
CREATE POLICY "Owners and admins can update members"
ON public.household_members FOR UPDATE TO authenticated
USING (
  private.get_user_household_role(household_id, auth.uid()) = 'owner'::public.household_role
  OR (
    private.get_user_household_role(household_id, auth.uid()) = 'admin'::public.household_role
    AND role <> 'owner'::public.household_role
  )
)
WITH CHECK (
  private.get_user_household_role(household_id, auth.uid()) = 'owner'::public.household_role
  OR (
    private.get_user_household_role(household_id, auth.uid()) = 'admin'::public.household_role
    AND role <> 'owner'::public.household_role
  )
);

DROP POLICY IF EXISTS "Owners and admins can remove members" ON public.household_members;
CREATE POLICY "Owners and admins can remove members"
ON public.household_members FOR DELETE TO authenticated
USING (
  private.get_user_household_role(household_id, auth.uid()) = 'owner'::public.household_role
  OR (
    private.get_user_household_role(household_id, auth.uid()) = 'admin'::public.household_role
    AND role <> 'owner'::public.household_role
  )
);
