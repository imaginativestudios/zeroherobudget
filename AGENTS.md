## Profile persistence
- Stage pre-signup onboarding under the returned account ID and consume it before session state is exposed; this preserves confirmation-delayed setup without assigning drafts to unrelated accounts.
- Update profile fields through functional `useUserLocalStorage` setters using the latest account-scoped stored value, so consecutive onboarding saves and separate hook instances cannot overwrite unrelated fields with stale React state.
- Store optional referral attribution in Supabase user metadata at signup (including confirmation-delayed signup), or via updateUser during signed-in onboarding; attribution must never gate signup or grant privileges.
- Wake the secret-authenticated referral worker on new profile creation, with service-only receipts and provider idempotency; exclude pre-existing accounts, lease concurrent batches, arm five-minute retries only while pending, and disarm after drain or before the provider's 24-hour idempotency window expires so email failures never block signup or duplicate mail.

## Realtime listeners
- Give each subscription-status effect a unique channel name and clean up its own channel; Supabase reuses identical topics, so concurrent hooks must not attach callbacks to an already subscribed channel.

## Celebrations and offline updates
- Evaluate achievements only after account storage and debts load; persist monotonic celebration receipts before effects to prevent remount and concurrent-hook replays.
- Confetti fires only through `src/lib/celebrate` for real milestones (debt paid off, $1,000 emergency fund, first budget), claimed once per account before firing and seeded silently on first sight; reduced motion skips it, so visits and refreshes never celebrate.
- Detect debt payoff transitions in both account debt-store writers and show one app-shell celebration; write-time claims prevent page-dependent and duplicate celebrations.
- Onboarding and Dashboard convert interest to whole work hours through `src/lib/workHours`, resolving salary with the existing pay-rate helper so both use the same conversion.
- `public/sw.js` retires the old offline worker; never register it.

## Legal footers
- Reuse LegalFooterNotice for page and Layout footers; PublicPageFooter covers standalone routes without an existing footer so each page has one copyright notice.

## Search metadata
- Keep route indexing in the app's shared Helmet metadata guard, allowing only public information pages; this covers private routes and removes noindex when navigating back to public pages.
- Set sitemap lastmod only from significant page-content changes, never a build or sitemap-generation timestamp, so dates remain trustworthy.
- Public educational guides use the shared SEO and standalone footer, with explicit public routes and sitemap entries, so they remain discoverable without entering the signed-in layout.

## Public payoff calculator
- Reuse the pure debt payoff engine with page-local React state only; report incomplete simulations without a payoff date and define work hours saved against the minimum-payment-only baseline so estimates remain comparable without storing visitor data.
- Default payoff simulations and schedules to a fixed original-minimums-plus-extra budget with rollover; explicitly disable rollover for the public calculator's minimum-only baseline so freed payments do not distort savings.
## Debt storage
- Debts live only in the account-scoped `debts` store; Debt Strategy and reports read it through `useDebtItems` (calculator shape), and the retired `bdt_debts` list is merged in once and removed, so every screen shows the same debts.

## Browser storage
- Access localStorage/sessionStorage only through `src/lib/safeStorage` helpers; browsers that block site data throw on access, which otherwise blanks the app.
- Import `src/lib/storageFallback` first in `main.tsx`; when the browser blocks site data it swaps in per-visit in-memory storage so the generated Supabase auth client never throws, while working storage is untouched.
- Paid bank access (beta or active/trialing subscription): `src/lib/api/bankAccess.server.ts` and its `supabase/functions/_shared/` copy; a test fails if they differ.

## Planned budget
- Synchronize `usePriorityLocalStorage` writes by account-scoped key across mounted readers and tabs, including visit-only updates, so Dashboard editors and derived budget views cannot retain stale amounts.
- Every screen that shows planned expenses or leftover for debt reads the Budget page's `expenses` list (via `useExpenses`/`useLocalExpenses`) with `useIncome`, and computes totals with `src/lib/budgetMath` (expense lines only), so the Budget page, Dashboard and Debt Strategy always agree.
- Signed-in transaction writes broadcast a change event that every `useLocalTransactions` instance reloads on, and bulk saves report the stored count, so imports appear right away and never over-report.

## Monthly income
- `useIncome` returns the sum of Budget Income-group lines when any is above 0, else saved `bdt_income` (default 0); the dashboard links to the Budget page instead of editing in that case, so there is one source of truth for income.

## Pay entry
- Onboarding accepts yearly salary or hourly; salary converts to `hourly_wage` via `src/lib/payRate` (salary / 2080, cents) and `pay_type`/`annual_salary` are display-only, so every time-value calculation keeps reading `hourly_wage`.
- Payment field wording comes from `src/lib/debtTypes` (`paymentLabel`): cards say minimum, loans say monthly; storage stays `minimum_payment` so payoff math is untouched.

## Celebration colors
- Confetti components pass semantic token names (for example `--accent`) to `confettiColors` in `src/lib/celebrate.ts` instead of raw hex, because canvas needs literal values; the helper reads the live document, so palettes follow the active theme and an unresolvable token falls back to the library's own defaults rather than an empty list.

## Heading case
- Headings, card titles and dialog titles are sentence case: capitalise the first word and proper nouns only, so "Link a bank account", not "Link a Bank Account".
- Proper nouns keep their capitals: Zero Hero, Zoe, Plaid, Stripe, and acronyms such as CSV, PDF, APR, AI. So "Bank connections via Plaid" and "CSV format tips".
- A new clause inside a heading may start with a capital ("Step 1: Establish your budget"); the check only reports capitals that cannot be justified.
- Deliberately all-caps eyebrow labels (NEXT PRIORITY) are left alone; they are a typographic device, not a heading.
- Budget category and group names are exempt: they are data matched against values already stored in users' budgets, so "Savings & Investments" stays as it is even where it renders as a heading. The check reads them from `src/lib/categoryRegistry` rather than keeping its own list.
- e2e/heading-case.spec.ts checks the rendered headings on every public and app route, so this does not drift back.

## Share previews
- Public page titles and descriptions live in `src/lib/publicRouteMeta.ts`; pages spread them into `<SEO>` and the root `head()` sends them in server HTML for link-preview crawlers. Add a public page to that map.

## Landing demo
- Render the product demo inline with native controls, no autoplay, and metadata-only preload so visitors choose when playback and audio begin.

## Money going to debt
- One number, `monthlyDebtExtra` in `src/lib/budgetMath` (hook `useDebtExtra`): leftover + Debt Payments lines named "Extra ..." + `bdt_plan_extra`. All payoff and available-for-debt figures use its `total`.
- The coach's extra line targets `strategyTargetDebt` and keeps the pre-draft leftover + extra lines; mirrored in `src/lib/api/draftBudgetStrategy.ts`.

## Calculator to onboarding
- Calculator entries reach onboarding only via sessionStorage (`src/lib/calculatorHandoff`); both completion writers save its debts and payment, so nothing leaves the browser before sign-up.

## Framework
- TanStack Start routes in `src/routes/`; root is `ssr: false`.
- Signed-in pages go under `src/routes/_app/` to inherit the `Layout` auth gate.

## Phone app
- The Expo app in `expo/` carries verbatim copies of the pure money rules in `expo/lib/shared/` (Metro cannot import `src/`); edit the `src/lib` original and copy it over, and a test fails if they differ, so phone and website show the same payoff dates.

## CSV money direction
- Both transaction importers (`mapTransactionCsv`, `applyMapping`) take amount and money in or out from `src/lib/moneyDirection` (direction column, then debit and credit columns, then signed amounts, then positive-only with income categories); never decide direction or parse money cells locally, so the two screens cannot disagree.

## Calendar dates
- Read a date-only string (YYYY-MM-DD) with `parseLocalDate` from `src/lib/dateUtils`, never `new Date(text)`, which means midnight UTC and shows the day before in US time zones; server code compares days as text with `src/lib/api/calendarDays`.

## Trial wording
- Signed-in trial and checkout wording comes from `src/lib/trialOffer` using `trialOffer` from `useSubscriptionStatus`; `check-subscription` and checkout both decide eligibility through `listPastSubscriptions` and `decideCheckout`, so pages never promise a trial checkout will not give.

## Checkout page styling
- Only the styled checkout-session request uses Stripe-Version `2025-09-30.clover` (with `billing_mode` classic); every other Stripe call stays on the pinned version, and a 400 to the styled request retries once as the plain request, so styling can never block payment.

## Email branding
- Email templates take header, footer, colors and button from `email-layout.tsx` (`src/lib/api/emails`, with an identical copy in `supabase/functions/stripe-webhook/_templates`; a test fails if they differ), so no template styles its own header or footer.
