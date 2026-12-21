import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { decideCheckout } from "./eligibility.ts";

const sub = (status: string, customerId = "cus_1") => ({ status, customerId });

Deno.test("a first-time customer gets a trial", () => {
  assertEquals(decideCheckout([]), { kind: "checkout", trial: true });
});

Deno.test("anyone who has subscribed before can buy, but without a trial", () => {
  for (const status of ["canceled", "incomplete_expired", "incomplete"]) {
    assertEquals(decideCheckout([sub(status)]), { kind: "checkout", trial: false }, status);
  }
});

Deno.test("a current plan blocks checkout, whichever customer record holds it", () => {
  for (const status of ["active", "trialing"]) {
    assertEquals(decideCheckout([sub("canceled"), sub("past_due"), sub(status, "cus_2")]).kind, "already_subscribed", status);
  }
});

Deno.test("an unresolved plan goes to the billing portal of the customer that holds it", () => {
  for (const status of ["past_due", "unpaid", "paused"]) {
    assertEquals(decideCheckout([sub("canceled"), sub(status, "cus_2")]), { kind: "billing_portal", customerId: "cus_2" }, status);
  }
});

Deno.test("checkout asks Stripe for canceled subscriptions too", async () => {
  const source = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  assertEquals(source.split("subscriptions.list(").length - 1, 1);
  assertEquals(source.includes('status: "all"'), true);
});
