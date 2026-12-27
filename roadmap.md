# Services moved into the app
- [x] Checked the live site's visitor-address handling, then moved the last eight app-called services (US check, checkout, waitlist signup, beta codes, chat, deletion code, welcome email, invitations) into the app. Live checks passed for the US check, address-based limits and a waitlist email; 52 app tests and 28 backend tests pass.
- [ ] Publish to switch the app over to them (waits on the owner), then try checkout, chat, the deletion code and a new signup's welcome email with a real account.

# Public Articles
- [x] Add /articles and the founder story, preserving Financial Tips and the strategies guide.
- [x] Wire public metadata, sitemap, footer links and page-test lists.
- [x] Five routing tests, exact 14-paragraph copy, desktop/390px/320px and dark-mode browser checks, server metadata/sitemap and build passed. Existing reflow and heading-case suites could not launch because their pinned Chromium is missing. Nothing published.

# Footer and trademark updates
- [x] Clarify the landing quick win and free/trial terms, and keep the beliefs and steps content visible without scroll-triggered opacity. Chromium verified phone, reduced-motion and monthly/annual pricing states; preview build passed. Standard Node runner remained blocked by its missing pinned browser.
- [x] Replace Landing's static device mockups and small demo preview with one full-width inline video; native play/pause passed at 1280, 768, 393 and 320px with no overflow or page errors. Preview build passed; standard first-visit test runner blocked by its missing browser. Nothing published.
- [x] Fix only six selected security findings: administrator self-granted beta access is blocked, signed-out beta validation no longer consumes invites, public waitlist emails exclude unsubscribe tokens, and bank entitlement applies to reconnect, reactivation and scheduled sync. Fourteen edge-function tests and TypeScript passed; live signed-out redemption preserved the invite count. Administrator and paid-account live paths remain untested. All other findings unchanged.
- [x] Close Dashboard personality gaps: shared hours, matching h1 font, incomplete-plan message, and page-wide debt celebrations; 11 regression checks and demo Transactions payoff passed, phone/desktop verified. Existing profiles have no suitable receipt field, so receipts remain browser-local; real signed-in and payment-modal flows are unverified. No schema changes or publishing.
- [x] Clarify public calculator search wording, add a verified two-card example and a visible homepage link; four calculator tests and phone/desktop checks passed, calculations/design preserved, not published.
- [x] Fix stale Dashboard budget readers with account-key synchronization; nine checks passed for inline edits, payoff dates, multi-row drafts and existing demo math. Real-account verification unavailable on user-managed Supabase; design unchanged and not published.
- [x] Fix sidebar ScrollArea width and soften active shadow only in Layout.tsx; Dashboard, Budget and Data Management verified at 1280px with demo data, equal 24px insets excluding the border, unclipped badge and preserved title spacing. Preview build passed.
- [x] Correct shared page-title spacing only in src/index.css; measured 73px phone/69px tablet headers including borders, verified 24px clearance and 40px desktop spacing across 18 route/viewport checks.
- [x] Activate event-driven referral emails to info@zeroherobudget.com via existing Resend; seven tests/type checks/build passed, live labeled test accepted by Resend and repeat check sent zero. Inbox receipt and real signup trigger remain unverified; no site publishing.
- [x] Show feedback to all signed-in users and collect optional onboarding referral answers in existing Supabase user metadata; 11 tests, type check, preview build, and mocked confirmation-delayed signup passed. Live authenticated saving is unverified on external Supabase; nothing published.
- [x] Resolve stale Search Console setup finding and add approved public debt-strategy comparison guide; 41 navigation/indexing tests, desktop/mobile checks, and preview build passed. Nothing published.
- [x] Correct shared payoff rollover and preserve the no-rollover public baseline; calculator guidance/content date updated, six calculation tests and preview build passed. Public calculator scenarios verified with available Chromium because the standard runner's browser is missing; nothing published.
- [x] Add public debt payoff calculator with browser-only state, shared payoff engine, footer links, and indexing; three calculator regressions and desktop/mobile flows passed using available Chromium, preview build passed. Broader search suite did not complete; nothing published.
- [x] Update public SEO, route search exclusions, home structured data, and page-specific sitemap dates; 47 regression checks and preview build passed using available Chromium. Public metadata and desktop/mobile hero checked; no publishing.
- [x] Fix navigation caching, sign-in tab selection, and account-scoped celebration replay; build and browser regression scenario passed. Standard Playwright runner blocked by missing matching browser; published update cycle unverified.
- [x] Add free onboarding signup and preserve entered setup details across account creation/confirmation.
- [x] Storage regression and preview checks passed; bank-link checks unchanged. Hosted signup remains unverified on external Supabase; existing browser e2e blocked by missing matching Playwright binary.
- [x] Remove duplicate copyright and add the legal notice to remaining pages.
- [x] Add trademark symbols to logos and prominent brand labels, preserving ordinary prose.
- [x] Verify desktop/mobile footers and logo rendering; build passes. App-layout checks used demo mode; authenticated checks are unavailable for the external Supabase project.- [x] Add plain-language data-handling copy: landing "Your data, handled with care" section, onboarding plan-step reassurance line, and "Encrypted connection" trust badge on Pricing and Checkout Success; four new e2e checks and preview build passed. Standard runner needed the installed Chromium build because the pinned 1.64.1 binary was absent; nothing published.

- [x] Visitor fixes: Apply This Plan saves the extra monthly payment to the plan with a remove control; public calculator entries pre-fill onboarding and save with the new account; US only notice on landing hero and onboarding step 1. Not published.

- [x] One shared number for money going to debt (leftover, extra debt payment lines, saved plan extra) across dashboard, surplus card, plan, reports and triggers; coach targets the chosen strategy's next debt; dashboard payoff card no longer prints $0 interest. Not published.

- [ ] On hold until after Product Hunt launch (Dec 15, 2026): "Since your last visit" dashboard card. Plan in .lovable/plan.md.
- [x] Budget coach never reduces the money already going to debt: its extra debt line keeps at least the pre-draft amount, savings only gets what is beyond it, and a shortfall from fixed bills is stated plainly. Not published.

# Phone app for the App Store
- [x] Phone app screens (Plan, Budget, Debt Strategy, Transactions) with example data, brand look, app icon and a first store listing. 16 rule tests pass; add, edit, delete with undo, strategy switch and clearing the example checked in Quick view, light and dark. Not checked on an iPhone.
- [ ] Website saves budgets and debts to the account (owner approved Dec 27), bringing each browser's existing budget and debts along once, so any device shows them.
- [ ] Phone sign-in with the Zero Hero account, reading and writing the same budget, debts and transactions; in-app account deletion.
- [ ] Store listing, privacy policy link, no in-app selling of the subscription until Apple in-app purchase is set up (owner step), Apple developer account (owner).
