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

// The signup half of this flow runs in the app; its guards are in
// src/test/movedEndpoints.test.ts.
Deno.test("waitlist addresses join only after confirming a valid time-limited token", async () => {
  const confirm = await read("confirm-waitlist/index.ts");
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

Deno.test("an unconfirmed email never counts as the account's email", async () => {
  const { confirmedEmail } = await import("./verifiedEmail.ts");
  assert(confirmedEmail({ email: "a@example.com", email_confirmed_at: "2026-12-01T00:00:00Z" }) === "a@example.com");
  assert(confirmedEmail({ email: "a@example.com", email_confirmed_at: null }) === null);
  assert(confirmedEmail({ email: "a@example.com" }) === null);
  assert(confirmedEmail({ email: null, email_confirmed_at: "2026-12-01T00:00:00Z" }) === null);
  assert(confirmedEmail(null) === null);
});

Deno.test("billing and bank access match Stripe customers only by a confirmed email", async () => {
  // Checkout, billing settings and subscription status run in the app; their
  // guards are in src/test/apiEndpoints.test.ts and movedEndpoints.test.ts.
  const access = await read("_shared/bankAccess.ts");
  assert(access.indexOf("confirmedEmail(user)") < access.indexOf("stripe.customers.list("));
  for (const path of ["sync-plaid-transactions/index.ts"]) {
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

Deno.test("bank sync keeps its position when transactions could not be stored", async () => {
  const source = await read("sync-plaid-transactions/index.ts");
  const upsertError = source.indexOf("if (txErr) {");
  const deleteError = source.indexOf("if (delErr) {");
  const guard = source.indexOf("if (writeFailed) {");
  const saveCursor = source.indexOf(".update({ cursor, last_synced_at");
  assert(upsertError > 0 && deleteError > 0 && guard > 0 && saveCursor > 0);
  // Both write failures set the flag, and the flag is checked before the
  // only place the position is saved.
  assertStringIncludes(source.slice(upsertError, upsertError + 140), "writeFailed = true");
  assertStringIncludes(source.slice(deleteError, deleteError + 140), "writeFailed = true");
  assert(guard < saveCursor);
  assertStringIncludes(source.slice(guard, saveCursor), "continue;");
  assert(source.split(".update({ cursor").length === 2);
});
