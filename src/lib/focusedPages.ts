/**
 * Pages where someone is finishing one step (signing in, resetting a password,
 * setting up, returning from checkout) or that are not part of the product.
 * The floating Feedback and Ask Zoe buttons stay off these pages.
 */
const FOCUSED_PAGE_ROOTS = [
  "/auth",
  "/reset-password",
  "/accept-invite",
  "/onboarding",
  "/plaid-oauth",
  "/checkout-success",
  "/unavailable",
  "/admin",
  "/internal",
  "/style-guide",
] as const;

/** True when the path is one of the focused pages or sits under one, by whole path segment. */
export function isFocusedPage(pathname: string): boolean {
  const path = (pathname.split(/[?#]/)[0] ?? "").replace(/\/+$/, "").toLowerCase();
  return FOCUSED_PAGE_ROOTS.some((root) => path === root || path.startsWith(`${root}/`));
}
