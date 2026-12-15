DROP POLICY "Users can view their own accounts" ON public.accounts;

CREATE POLICY "Users can view their own accounts"
ON public.accounts
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  AND (
    household_id IS NULL
    OR private.user_in_household(household_id)
  )
);