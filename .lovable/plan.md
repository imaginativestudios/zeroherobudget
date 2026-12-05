# "Since your last visit" dashboard card

## Answers to your questions

**1. Is a last visit or snapshot stored today?**
No. Nothing stores a user's last visit or a past freedom date or debt total. `profiles` has only name, email and subscription fields. Debts and budgets have no history: each edit overwrites the value.
New storage needed: one table, `user_visit_snapshots`, with one row per user. Columns: `user_id`, `last_visit_at`, `total_debt`, `freedom_month` (date, first of month), `transaction_count_seen`, `dismissed_for_visit_at`, `updated_at`. RLS scoped to the user's own row. A table is used instead of new `profiles` columns because `profiles` already has triggers that block field changes.

**2. Is there a "waiting for review" concept?**
No. Transactions have no reviewed or confirmed flag. The closest signals:
- Category "Uncategorized". Bank imports and CSV imports put spending there when no category matches.
- Transactions added since the last visit, mostly from the daily bank sync.
Recommendation: count Uncategorized outflows. It is real, and it goes down when the user fixes it. A true "reviewed" flag would need a new column plus review UI, which is a separate feature.

**3. Where are the numbers computed, and where is the data?**
All on the device. The freedom date is computed in the browser on the Dashboard from the payoff simulator. Debt totals add up debts read from browser storage.
- Budgets, debts and the debt strategy are stored only in the browser, per account. They are not synced.
- Transactions and accounts are stored in Supabase.
Limits for this card:
- The snapshot can only be taken on the device the user is using. On a second device with no debts saved, the card would show the wrong numbers. Fix: skip the card when this device has no debts, and record which numbers came from which device.
- The freedom date only has month precision ("Nov 2028"). "2 weeks sooner" can't be computed honestly. The change will be shown in months: "1 month sooner", "no change", "2 months later".
- "Debt paid" means the drop in total debt balance. Adding a new debt would hide paid amounts, so the card uses the sum of decreases on debts that existed at both times. Debts removed entirely count as paid only if the user marked them paid off.

**4. Scheduled jobs and email today**
Already in place:
- pg_cron and pg_net are turned on.
- Cron job `sync-plaid-transactions-daily` calls a function, protected by `CRON_SECRET`.
- A five-minute retry job for `referral-notifications`, which only runs while emails are waiting.
- Transactional email through Resend, with a verified notifications domain, in `send-invitation`, `send-deletion-code`, `referral-notifications`, `subscribe-waitlist` and `stripe-webhook`. There is shared logging (`emailLogger`, `email_logs`), and waitlist unsubscribe tokens.
Needed for a weekly email:
- A new weekly cron job and function.
- Email preference and unsubscribe for users (only the waitlist has one today).
- Most important: the numbers would have to be on the server. Debts and budgets are browser-only today, so the server can't compute debt paid or the freedom date. Either sync debts and budgets to Supabase first, or have the email use the snapshot row from the last visit, which would be out of date.

**5. Size and risks**
Medium: about 1.5 to 2.5 days.
Risks:
- "Update when the session ends" is unreliable in browsers. Phones close tabs without warning. Plan: save when the page is hidden or closed (`visibilitychange`/`pagehide`), plus on sign out. Read the stored row once on load, before any save, so the card compares against the previous visit.
- Dashboard tests: a new card at the top moves content. Visual baselines for the Dashboard will change. The card is hidden in demo mode and the Playwright suite mostly uses demo or mocked sign-in, so most specs are unaffected. The mocked sign-in specs will need the new table request mocked.
- The 320px reflow check needs the card to wrap cleanly.

## Plan

1. Migration: create `user_visit_snapshots` with GRANTs, RLS (owner select, insert, update) and an `updated_at` trigger.
2. Pure helper `src/lib/sinceLastVisit.ts`: given the previous snapshot and current values, return show or hide, debt paid, month change and direction, and button choice. Rules: signed in, not demo, 24+ hours since last visit, at least one value changed, not dismissed for this visit.
3. Hook `useSinceLastVisit`: read the row once on load and keep it in memory. Save the current snapshot on hide, close and sign out. Dismiss writes `dismissed_for_visit_at`.
4. Card `SinceLastVisitCard`, above the first Dashboard tile, full width on phones. Contents in order: heading, debt paid (bold), freedom date and change (bold date), review count, one primary button ("Review transactions" goes to Transactions filtered to Uncategorized; "View my plan" goes to Debt Strategy), and a close button with an accessible name. When the date moved later: "Your date moved to {date}. Here is what changed." Uses design tokens, 8pt spacing, AA contrast, no italics, no em dashes, no confetti or sound.
5. Tests: unit tests for the helper rules (24-hour cutoff, unchanged hides, later date wording, button choice). E2E for signed in with a mocked row: card shows, dismiss hides it, demo never shows it, 320px no overflow.
6. AGENTS.md rule: the snapshot comes from the device and is read before it is saved.

## Decisions for you
- Show the freedom date change in months instead of weeks (recommended, because the plan only knows the month).
- "Waiting for review" means Uncategorized outflows.
