import {
  assert,
  assertFalse,
  assertStringIncludes,
} from "https://deno.land/std@0.190.0/testing/asserts.ts";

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

Deno.test("signed-out beta validation returns before consuming an invite use", async () => {
  const source = await read("redeem-beta-code/index.ts");
  const signedOutReturn = source.indexOf("if (!userId)");
  const claim = source.indexOf('admin.rpc("claim_beta_invite_use"');
  assert(signedOutReturn >= 0);
  assert(claim > signedOutReturn);
  assertStringIncludes(source.slice(signedOutReturn, claim), "userGranted: false");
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
