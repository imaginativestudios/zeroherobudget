ALTER POLICY "Users can view their own debts" ON public.debts
  USING (
    user_id = auth.uid()
    AND (household_id IS NULL OR private.user_in_household(household_id))
  );

ALTER POLICY "Users can view their own expenses" ON public.expenses
  USING (
    user_id = auth.uid()
    AND (household_id IS NULL OR private.user_in_household(household_id))
  );

ALTER POLICY "Users can view their own subscription matches" ON public.subscription_matches
  USING (
    user_id = auth.uid()
    AND (household_id IS NULL OR private.user_in_household(household_id))
  );

ALTER POLICY "Users can view their own subscriptions" ON public.subscriptions
  USING (
    user_id = auth.uid()
    AND (household_id IS NULL OR private.user_in_household(household_id))
  );

ALTER POLICY "Users can view their own categorization history" ON public.transaction_categorization_history
  USING (
    user_id = auth.uid()
    AND (household_id IS NULL OR private.user_in_household(household_id))
  );

ALTER POLICY "Users can view their own transactions" ON public.transactions
  USING (
    user_id = auth.uid()
    AND (household_id IS NULL OR private.user_in_household(household_id))
  );

ALTER POLICY "Inviters can view their sent invitations" ON public.household_invitations
  USING (
    invited_by = auth.uid()
    AND private.user_in_household(household_id)
  );

ALTER TABLE public.waitlist_signups
  ADD COLUMN confirmation_token_hash text,
  ADD COLUMN confirmation_expires_at timestamp with time zone,
  ADD COLUMN confirmed_at timestamp with time zone;

-- Preserve every address already on the list. Only new signups require the
-- confirmation introduced by this migration.
UPDATE public.waitlist_signups
SET confirmed_at = created_at
WHERE confirmed_at IS NULL;

CREATE INDEX waitlist_signups_confirmation_token_hash_idx
  ON public.waitlist_signups (confirmation_token_hash)
  WHERE confirmation_token_hash IS NOT NULL;