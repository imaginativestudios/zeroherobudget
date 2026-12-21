// Applies Stripe subscription changes to the right profile. Rows are matched on
// the Stripe customer ID, or on the user_id that create-checkout puts in the
// metadata. Never match on an email address.

type Result = PromiseLike<{ data: { id: string }[] | null; error: { message: string } | null }>;
interface Filter {
  eq(column: string, value: string): Filter;
  is(column: string, value: null): Filter;
  select(columns: string): Result;
}
export interface ProfileClient {
  from(table: string): { update(values: Record<string, unknown>): Filter };
}

/** Returns true when a profile was updated. */
export async function updateProfileForCustomer(
  client: unknown,
  customerId: string,
  metadataUserId: string | null | undefined,
  fields: Record<string, unknown>,
): Promise<boolean> {
  const db = client as ProfileClient;
  const byCustomer = await db.from("profiles").update(fields)
    .eq("stripe_customer_id", customerId).select("id");
  if (byCustomer.error) {
    console.error("Failed to update profile by customer:", byCustomer.error.message);
    return false;
  }
  if (byCustomer.data?.length) return true;

  // Stripe can deliver a subscription event before checkout.session.completed
  // has stored the customer ID. Never replace a different stored customer.
  if (metadataUserId) {
    const byUser = await db.from("profiles")
      .update({ ...fields, stripe_customer_id: customerId })
      .eq("id", metadataUserId).is("stripe_customer_id", null).select("id");
    if (byUser.error) {
      console.error("Failed to update profile by user:", byUser.error.message);
      return false;
    }
    if (byUser.data?.length) return true;
  }

  console.error("No profile matches this Stripe customer", { customerId });
  return false;
}
