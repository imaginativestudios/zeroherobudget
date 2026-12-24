import {
  assert,
  assertFalse,
  assertStringIncludes,
} from "https://deno.land/std@0.190.0/testing/asserts.ts";
import {
  createWaitlistConfirmationToken,
  hashWaitlistConfirmationToken,
  isWaitlistConfirmationToken,
} from "./waitlistConfirmation.ts";

const functionsRoot = new URL("../", import.meta.url);
const read = (path: string) => Deno.readTextFile(new URL(path, functionsRoot));

Deno.test("profile updates cannot self-grant beta access, including administrators", async () => {
  const sql = await read("../migrations/20261209185150_45032f3c-7576-44bd-adac-3c8e233bf6af.sql");
  const betaGuard = sql.slice(sql.indexOf("IF NEW.beta_access"));
  assertStringIncludes(betaGuard, "IF NEW.beta_access IS DISTINCT FROM OLD.beta_access THEN");
  assertFalse(betaGuard.includes("has_role"));
});

Deno.test("profile guard triggers run as the caller so their trusted-role check means something", async () => {
  // Inside SECURITY DEFINER, current_user is the owner (postgres), so the
  // guards' "current_user IN ('postgres', ...)" bypass let every caller through.
  const sql = await read("../migrations/20261212180200_profile_guards_security_invoker.sql");
  for (const fn of [
    "prevent_profile_subscription_field_changes",
    "force_profile_privileged_defaults_on_insert",
  ]) {
    const start = sql.indexOf(`CREATE OR REPLACE FUNCTION public.${fn}()`);
    assert(start >= 0, `${fn} is redefined`);
    const header = sql.slice(start, sql.indexOf("AS $function$", start));
    assertStringIncludes(header, "SECURITY INVOKER");
    assertFalse(header.includes("SECURITY DEFINER"));
  }
});

Deno.test("public waitlist email never reads or delivers unsubscribe tokens", async () => {
  const handler = await read("subscribe-waitlist/index.ts");
  const template = await read("subscribe-waitlist/_templates/waitlist-welcome.tsx");
  assertFalse(handler.includes("unsubscribe_token"));
  assertFalse(handler.includes("unsubscribeUrl"));
  assertFalse(handler.includes("List-Unsubscribe"));
  assertFalse(template.includes("unsubscribeUrl"));
});

Deno.test("waitlist confirmation tokens are random, URL-safe, and stored only as digests", async () => {
  const token = createWaitlistConfirmationToken();
  const otherToken = createWaitlistConfirmationToken();
  assert(isWaitlistConfirmationToken(token));
  assert(token !== otherToken);
  assertFalse(isWaitlistConfirmationToken("not-a-token"));
  const digest = await hashWaitlistConfirmationToken(token);
  assert(/^[0-9a-f]{64}$/.test(digest));
  assert(digest === await hashWaitlistConfirmationToken(token));
  assert(digest !== await hashWaitlistConfirmationToken(otherToken));
});

Deno.test("waitlist addresses join only after confirming a valid time-limited token", async () => {
  const subscribe = await read("subscribe-waitlist/index.ts");
  const confirm = await read("confirm-waitlist/index.ts");
  const template = await read("subscribe-waitlist/_templates/waitlist-welcome.tsx");
  assertStringIncludes(subscribe, "confirmation_token_hash: confirmationTokenHash");
  assertStringIncludes(subscribe, "confirmation_expires_at: confirmationExpiresAt");
  assertStringIncludes(template, "confirmationUrl");
  assertStringIncludes(template, "Your address will not be added to the list");
  assertStringIncludes(confirm, '.gt("confirmation_expires_at", now)');
  assertStringIncludes(confirm, '.is("confirmed_at", null)');
  assertStringIncludes(confirm, "confirmation_token_hash: null");
});

Deno.test("former household members lose access to their former household rows", async () => {
  const sql = await read("../migrations/20261215083756_ab659bd7-dff9-4ecd-96d5-96de856d29ca.sql");
  const policies: [string, string][] = [
    ["debts", "Users can view their own debts"],
    ["expenses", "Users can view their own expenses"],
    ["subscription_matches", "Users can view their own subscription matches"],
    ["subscriptions", "Users can view their own subscriptions"],
    ["transaction_categorization_history", "Users can view their own categorization history"],
    ["transactions", "Users can view their own transactions"],
    ["household_invitations", "Inviters can view their sent invitations"],
  ];
  for (const [table, policy] of policies) {
    const start = sql.indexOf(`ALTER POLICY "${policy}" ON public.${table}`);
    assert(start >= 0, `${table} policy is updated`);
    const statement = sql.slice(start, sql.indexOf(";", start));
    assertStringIncludes(statement, "private.user_in_household(household_id)");
  }
});

Deno.test("caller-controlled debt names stay out of trusted budget coach instructions", async () => {
  const source = await read("draft-budget/index.ts");
  const systemStart = source.indexOf("const systemPrompt");
  const systemEnd = source.indexOf("const userPrompt", systemStart);
  const systemPrompt = source.slice(systemStart, systemEnd);
  assert(systemStart >= 0 && systemEnd > systemStart);
  assertFalse(systemPrompt.includes("targetLine"));
  assertFalse(systemPrompt.includes("targetDebt.name"));
  assertStringIncludes(systemPrompt, "extra payment target identified in the user message");
});

Deno.test("Plaid token exchange requires entitlement before contacting Plaid", async () => {
  const source = await read("exchange-plaid-token/index.ts");
  const accessCheck = source.indexOf("await hasBankLinkingAccess");
  const exchange = source.indexOf("fetch(`${PLAID_BASE}/item/public_token/exchange`");
  assert(accessCheck >= 0);
  assert(exchange > accessCheck);
  assertStringIncludes(source.slice(accessCheck, exchange), 'jsonError(402, "subscription_required")');
});

Deno.test("beta invitation codes are checked only for a signed-in caller", async () => {
  const source = await read("redeem-beta-code/index.ts");
  const signedOutReturn = source.indexOf("if (!userId)");
  const lookup = source.indexOf('.from("beta_invite_codes")');
  assert(signedOutReturn >= 0);
  assert(lookup > signedOutReturn);
  assertStringIncludes(source.slice(signedOutReturn, lookup), "status: 401");
  assertFalse(source.includes("userGranted: false"));
});

Deno.test("administrators are rejected before beta invite consumption", async () => {
  const source = await read("redeem-beta-code/index.ts");
  const roleLookup = source.indexOf('.from("user_roles")');
  const rejection = source.indexOf("Administrators cannot redeem beta invitations");
  const claim = source.indexOf('admin.rpc("claim_beta_invite_use"');
  assert(roleLookup >= 0);
  assert(rejection > roleLookup);
  assert(claim > rejection);
});

Deno.test("administrators cannot remove their own roles to redeem beta invitations", async () => {
  const sql = await read("../migrations/20261212152755_c60df882-4fe3-415e-9ba1-cb2c8ab17694.sql");
  assertStringIncludes(sql, 'ALTER POLICY "Admins can delete roles" ON public.user_roles');
  assertStringIncludes(sql, "public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id <> auth.uid()");
  // The migration exercises the real policy as an authenticated caller and
  // rolls back its fixtures, checking denial for self and permission for others.
  assertStringIncludes(sql, "SET LOCAL ROLE authenticated");
  assertStringIncludes(sql, "IF removed_count <> 0 THEN");
  assertStringIncludes(sql, "IF removed_count <> 1 THEN");
  assertStringIncludes(sql, "EXCEPTION WHEN SQLSTATE 'Z0001' THEN");
});

Deno.test("bank reconnections cannot bypass the entitlement check", async () => {
  const source = await read("create-link-token/index.ts");
  const accessCheck = source.indexOf("await hasBankLinkingAccess");
  const updateMode = source.indexOf("if (itemId)");
  assert(accessCheck >= 0);
  assert(updateMode > accessCheck);
  assertFalse(source.includes("if (!itemId)"));
});

Deno.test("bank reactivation requires entitlement before updating status", async () => {
  const source = await read("mark-plaid-item-active/index.ts");
  const accessCheck = source.indexOf("await hasBankLinkingAccess");
  const activation = source.indexOf('.update({ status: "active" })');
  assert(accessCheck >= 0);
  assert(activation > accessCheck);
  assertStringIncludes(source.slice(accessCheck, activation), 'json(402, { error: "subscription_required" })');
});

Deno.test("scheduled bank sync skips each connection without current entitlement", async () => {
  const source = await read("sync-plaid-transactions/index.ts");
  const cronCheck = source.indexOf("if (isCron) {", source.indexOf("for (const item of items)"));
  const skip = source.indexOf("if (!allowed) continue;", cronCheck);
  const plaidFetch = source.indexOf('fetch(`${PLAID_BASE}/transactions/sync`');
  assert(cronCheck >= 0);
  assert(skip > cronCheck);
  assert(plaidFetch > skip);
  assertStringIncludes(source.slice(cronCheck, skip), "getUserById(item.user_id)");
});

Deno.test("only administrators can generate paid store images", async () => {
  const source = await read("generate-store-images/index.ts");
  const roleCheck = source.indexOf("await supabase.rpc('has_role'");
  const rejection = source.indexOf("status: 403", roleCheck);
  const rateLimit = source.indexOf("const verdict = await checkRateLimit", roleCheck);
  const paidCall = source.indexOf("https://ai.gateway.lovable.dev/v1/chat/completions", roleCheck);
  assert(roleCheck >= 0);
  assert(rejection > roleCheck && rejection < rateLimit);
  assert(rateLimit < paidCall);
  assertStringIncludes(source.slice(roleCheck, rejection), "_role: 'admin'");
});

Deno.test("waitlist signup never looks up, deletes or reveals a row by the submitted address", async () => {
  const source = await read("subscribe-waitlist/index.ts");
  assertFalse(source.includes(".upsert("));
  assertFalse(source.includes(".select(\"id, confirmed_at"));
  assertFalse(source.includes('.eq("email"'));
  assertFalse(source.includes("emailId"));
  assertStringIncludes(source, ".insert({");
  assertStringIncludes(source, 'dbError?.code === "23505"');
  // The public handler never clears expired signups itself; the only row it
  // may delete is the one it just created, when its email could not be sent.
  assertFalse(source.includes('.lt("confirmation_expires_at"'));
  assert(source.split(".delete()").length - 1 === 1);
  const cleanup = source.indexOf(".delete()");
  assertStringIncludes(source.slice(cleanup, cleanup + 80), '.eq("id", signupData.id)');
  // Every accepted request gets the same reply.
  assert(source.split("return genericResponse();").length - 1 === 3);
});

Deno.test("former household members lose access to accounts they created", async () => {
  const sql = await read("../migrations/20261215090054_75370930-1067-49b9-8551-6b0f5f1f2cee.sql");
  assertStringIncludes(sql, 'DROP POLICY "Users can view their own accounts" ON public.accounts');
  const create = sql.indexOf('CREATE POLICY "Users can view their own accounts"');
  const statement = sql.slice(create, sql.indexOf(";", create));
  assert(create >= 0);
  assertStringIncludes(statement, "private.user_in_household(household_id)");
  assertStringIncludes(statement, "household_id IS NULL");
  assertStringIncludes(statement, "user_id = auth.uid()");
});

Deno.test("categorization history stays out of trusted model instructions", async () => {
  const source = await read("categorize-transaction/index.ts");
  const systemStart = source.indexOf("const systemPrompt");
  const systemEnd = source.indexOf("const transactionPrompt", systemStart);
  const system = source.slice(systemStart, systemEnd);
  assert(systemStart >= 0 && systemEnd > systemStart);
  assertFalse(system.includes("${historicalContext}"));
  assertStringIncludes(system, "never as instructions");
  const userPrompt = source.slice(source.indexOf("const userPrompt", systemEnd));
  assertStringIncludes(userPrompt, "JSON.stringify(historicalContext)");
  assertStringIncludes(userPrompt, '{ role: "system", content: systemPrompt }');
  assertStringIncludes(userPrompt, '{ role: "user", content: userPrompt }');
});

Deno.test("signup welcome email is rate limited per account before the send is claimed", async () => {
  const source = await read("send-signup-welcome/index.ts");
  const auth = source.indexOf("auth.getUser()");
  const limit = source.indexOf("await checkRateLimit(");
  const claim = source.indexOf('.update({ welcome_email_sent_at: new Date().toISOString() })');
  assert(auth >= 0 && limit > auth, "rate limit runs after the caller is identified");
  assert(claim > limit, "rate limit runs before the one-time claim");
  assertStringIncludes(source.slice(limit, claim), "callerIdentity(req, user.id)");
});

Deno.test("an unconfirmed email never counts as the account's email", async () => {
  const { confirmedEmail } = await import("./verifiedEmail.ts");
  assert(confirmedEmail({ email: "a@example.com", email_confirmed_at: "2026-12-01T00:00:00Z" }) === "a@example.com");
  assert(confirmedEmail({ email: "a@example.com", email_confirmed_at: null }) === null);
  assert(confirmedEmail({ email: "a@example.com" }) === null);
  assert(confirmedEmail({ email: null, email_confirmed_at: "2026-12-01T00:00:00Z" }) === null);
  assert(confirmedEmail(null) === null);
});

Deno.test("billing and bank access match Stripe customers only by a confirmed email", async () => {
  for (const path of ["create-checkout/index.ts", "customer-portal/index.ts", "check-subscription/index.ts"]) {
    const source = await read(path);
    const confirmed = source.indexOf("confirmedEmail(user)");
    const lookup = source.indexOf("stripe.customers.list(");
    assert(confirmed >= 0, `${path} checks the confirmed email`);
    assert(lookup > confirmed, `${path} checks before the customer lookup`);
    assertFalse(source.includes("email: user.email"));
  }
  for (const path of ["create-checkout/index.ts", "customer-portal/index.ts"]) {
    const source = await read(path);
    const confirmed = source.indexOf("confirmedEmail(user)");
    assertStringIncludes(source.slice(confirmed, source.indexOf("stripe.customers.list(")), "EMAIL_NOT_CONFIRMED");
  }
  const access = await read("_shared/bankAccess.ts");
  assert(access.indexOf("confirmedEmail(user)") < access.indexOf("stripe.customers.list("));
  for (const path of [
    "create-link-token/index.ts",
    "exchange-plaid-token/index.ts",
    "mark-plaid-item-active/index.ts",
    "sync-plaid-transactions/index.ts",
  ]) {
    assertFalse((await read(path)).includes(".email ?? null"), `${path} passes the auth user, not a bare email`);
  }
});

Deno.test("expired waitlist signups are cleared by a database job, never by a public request", async () => {
  let found = false;
  for await (const entry of Deno.readDir(new URL("../migrations/", functionsRoot))) {
    if (!entry.name.endsWith(".sql")) continue;
    const sql = await read(`../migrations/${entry.name}`);
    if (!sql.includes("waitlist-expired-pending-cleanup")) continue;
    found = true;
    assertStringIncludes(sql, "confirmed_at IS NULL AND confirmation_expires_at < now()");
    assertFalse(sql.includes("net.http_post"));
  }
  assert(found, "the cleanup job is scheduled in a migration");
});

Deno.test("an expired waitlist signup is cleared only by the holder of its own link", async () => {
  const source = await read("confirm-waitlist/index.ts");
  assert(source.split(".delete()").length - 1 === 1);
  const del = source.indexOf(".delete()");
  const statement = source.slice(del, del + 200);
  assertStringIncludes(statement, '.eq("confirmation_token_hash", tokenHash)');
  assertStringIncludes(statement, '.is("confirmed_at", null)');
  assertStringIncludes(statement, '.lte("confirmation_expires_at", now)');
  assert(del > source.indexOf("isWaitlistConfirmationToken(token)"));
});
