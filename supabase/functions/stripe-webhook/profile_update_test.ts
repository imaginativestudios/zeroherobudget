import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { updateProfileForCustomer } from "./profileUpdate.ts";

type Row = Record<string, unknown> & { id: string };

// Minimal stand-in for the supabase-js update().eq().is().select() chain.
const fakeClient = (rows: Row[]) => ({
  from: () => ({
    update(values: Record<string, unknown>) {
      let matched = rows;
      const chain = {
        eq(c: string, v: string) { matched = matched.filter((r) => r[c] === v); return chain; },
        is(c: string, v: null) { matched = matched.filter((r) => (r[c] ?? null) === v); return chain; },
        select() {
          for (const r of matched) Object.assign(r, values);
          return Promise.resolve({ data: matched.map((r) => ({ id: r.id })), error: null });
        },
      };
      return chain;
    },
  }),
});

Deno.test("only the profile holding the Stripe customer is updated, even when emails match", async () => {
  const rows: Row[] = [
    { id: "payer", email: "payer@example.com", stripe_customer_id: "cus_1" },
    { id: "other", email: "payer@example.com", stripe_customer_id: null },
  ];
  assertEquals(await updateProfileForCustomer(fakeClient(rows), "cus_1", "payer", { subscription_status: "active" }), true);
  assertEquals(rows.map((r) => r.subscription_status), ["active", undefined]);
});

Deno.test("an event that arrives before checkout completes is matched by user_id", async () => {
  const rows: Row[] = [{ id: "payer", stripe_customer_id: null }];
  assertEquals(await updateProfileForCustomer(fakeClient(rows), "cus_1", "payer", { subscription_status: "trialing" }), true);
  assertEquals(rows[0], { id: "payer", stripe_customer_id: "cus_1", subscription_status: "trialing" });
});

Deno.test("a different stored customer is never replaced, and no match changes nothing", async () => {
  const rows: Row[] = [{ id: "payer", stripe_customer_id: "cus_other" }];
  assertEquals(await updateProfileForCustomer(fakeClient(rows), "cus_1", "payer", { subscription_status: "active" }), false);
  assertEquals(await updateProfileForCustomer(fakeClient(rows), "cus_1", undefined, { subscription_status: "active" }), false);
  assertEquals(rows[0], { id: "payer", stripe_customer_id: "cus_other" });
});

Deno.test("the webhook never matches profiles by email", async () => {
  const source = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  assertEquals(/\.eq\(\s*['"]email['"]/.test(source), false);
});
