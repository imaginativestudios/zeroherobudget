/**
 * The account's email only once its owner has confirmed it. Anything that
 * matches a Stripe customer by email must use this, because an unconfirmed
 * address can belong to someone else.
 */
export function confirmedEmail(
  user: { email?: string | null; email_confirmed_at?: string | null } | null | undefined,
): string | null {
  if (!user?.email || !user.email_confirmed_at) return null;
  return user.email;
}
