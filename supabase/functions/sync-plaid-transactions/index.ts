import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCors } from "../_shared/cors.ts";
import { hasBankLinkingAccess } from "../_shared/bankAccess.ts";

const PLAID_ENV = (Deno.env.get("PLAID_ENV") || "sandbox").toLowerCase();
const PLAID_BASE =
  PLAID_ENV === "production" ? "https://production.plaid.com"
  : PLAID_ENV === "development" ? "https://development.plaid.com"
  : "https://sandbox.plaid.com";

// Map Plaid PFC primary -> internal budget category buckets used in the app
function mapCategory(plaidCategory: string | null | undefined, amount: number): string {
  if (!plaidCategory) return amount < 0 ? "Income" : "Other";
  const c = plaidCategory.toUpperCase();
  if (c.includes("INCOME") || c.includes("TRANSFER_IN")) return "Income";
  if (c.includes("FOOD") || c.includes("RESTAURANT")) return "Food & Dining";
  if (c.includes("GROCER")) return "Groceries";
  if (c.includes("TRANSPORT") || c.includes("TRAVEL")) return "Transportation";
  if (c.includes("RENT") || c.includes("MORTGAGE") || c.includes("UTILIT")) return "Housing";
  if (c.includes("ENTERTAIN") || c.includes("RECREATION")) return "Entertainment";
  if (c.includes("MEDICAL") || c.includes("HEALTH")) return "Healthcare";
  if (c.includes("LOAN") || c.includes("DEBT")) return "Debt Payment";
  if (c.includes("SHOP") || c.includes("MERCHANDISE")) return "Shopping";
  return "Other";
}

Deno.serve(async (req) => {
  const corsHeaders = buildCors(req);

  function jsonError(status: number, error: string) {
    return new Response(JSON.stringify({ error }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const cronSecret = Deno.env.get("CRON_SECRET");
    const cronHeader = req.headers.get("x-cron-secret");
    const isCron = !!cronSecret && cronHeader === cronSecret;

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } }
    );

    let userIdFilter: string | null = null;

    if (!isCron) {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader?.startsWith("Bearer ")) return jsonError(401, "Unauthorized");

      const supabaseAuth = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: authHeader } } }
      );
      const { data: userData, error: userErr } = await supabaseAuth.auth.getUser();
      if (userErr || !userData?.user) return jsonError(401, "Unauthorized");
      userIdFilter = userData.user.id;
      if (!(await hasBankLinkingAccess(userIdFilter, userData.user))) {
        return jsonError(402, "subscription_required");
      }
    }

    const clientId = Deno.env.get("PLAID_CLIENT_ID");
    const secret = Deno.env.get("PLAID_SECRET");
    if (!clientId || !secret) return jsonError(500, "Plaid not configured");

    // Fetch plaid_items: caller's items for user requests, all active items for cron
    let itemsQuery = supabaseAdmin
      .from("plaid_items")
      .select("id, item_id, access_token, cursor, household_id, user_id")
      .eq("status", "active");
    if (userIdFilter) itemsQuery = itemsQuery.eq("user_id", userIdFilter);
    const { data: items, error: itemsErr } = await itemsQuery;
    if (itemsErr) {
      console.error("plaid_items fetch error:", itemsErr);
      return jsonError(500, "Failed to load bank connections");
    }
    if (!items || items.length === 0) {
      return new Response(JSON.stringify({ synced: 0, items: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let totalAdded = 0;
    let totalModified = 0;
    let totalRemoved = 0;
    let syncedItems = 0;
    let failedItems = 0;
    const scheduledAccess = new Map<string, boolean>();

    for (const item of items) {
      // Scheduled sync must stop when an account's beta or paid access ends.
      // User-initiated sync was already authorized above, so only cron needs
      // this per-item check.
      if (isCron) {
        let allowed = scheduledAccess.get(item.user_id);
        if (allowed === undefined) {
          const { data: ownerData, error: ownerError } = await supabaseAdmin.auth.admin.getUserById(item.user_id);
          if (ownerError) console.error("Scheduled sync access lookup failed");
          allowed = !ownerError && !!ownerData.user
            ? await hasBankLinkingAccess(item.user_id, ownerData.user)
            : false;
          scheduledAccess.set(item.user_id, allowed);
        }
        if (!allowed) continue;
      }
      syncedItems += 1;

      // Look up account_id mapping for this item
      const { data: accs } = await supabaseAdmin
        .from("accounts")
        .select("id, plaid_account_id")
        .eq("plaid_item_id", item.id);
      const accMap = new Map<string, string>(
        (accs || []).map((a: any) => [a.plaid_account_id, a.id])
      );

      // Pull pages from /transactions/sync
      let cursor: string | null = item.cursor || null;
      let hasMore = true;
      const added: any[] = [];
      const modified: any[] = [];
      const removed: any[] = [];
      let loginRequired = false;

      while (hasMore) {
        const syncRes = await fetch(`${PLAID_BASE}/transactions/sync`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            client_id: clientId,
            secret,
            access_token: item.access_token,
            cursor: cursor ?? undefined,
            count: 500,
          }),
        });
        const syncData = await syncRes.json();
        if (!syncRes.ok) {
          console.error("Plaid sync error:", syncData?.error_code);
          if (["ITEM_LOGIN_REQUIRED", "PENDING_EXPIRATION", "PENDING_DISCONNECT"].includes(syncData?.error_code)) {
            loginRequired = true;
            await supabaseAdmin
              .from("plaid_items")
              .update({ status: "login_required" })
              .eq("id", item.id);
          }
          break;
        }
        added.push(...(syncData.added || []));
        modified.push(...(syncData.modified || []));
        removed.push(...(syncData.removed || []));
        cursor = syncData.next_cursor;
        hasMore = !!syncData.has_more;
      }

      if (loginRequired) continue;

      // Set when a page of changes could not be stored. The sync position
      // then stays where it was, so the next sync pulls the same changes again
      // instead of skipping them for good.
      let writeFailed = false;

      // Upsert added + modified
      const upserts = [...added, ...modified].map((tx: any) => {
        const accountId = accMap.get(tx.account_id);
        if (!accountId) return null;
        // Plaid: positive amount = money out, negative = money in
        const amount = Math.abs(tx.amount);
        const flow = tx.amount < 0 ? "income" : "expense";
        const plaidCat = tx.personal_finance_category?.primary || tx.category?.[0];
        return {
          user_id: item.user_id,
          household_id: item.household_id,
          account_id: accountId,
          plaid_transaction_id: tx.transaction_id,
          date: tx.date,
          amount,
          description: tx.merchant_name || tx.name || "Unknown",
          category: mapCategory(plaidCat, tx.amount),
          flow,
        };
        // Type predicate rather than plain .filter(Boolean): the runtime
        // behaviour is identical, but Boolean does not narrow the element type,
        // so .upsert() saw `T | null` and failed to typecheck.
      }).filter((t): t is NonNullable<typeof t> => t !== null);

      if (upserts.length > 0) {
        const { error: txErr } = await supabaseAdmin
          .from("transactions")
          .upsert(upserts, { onConflict: "plaid_transaction_id" });
        if (txErr) {
          console.error("transactions upsert error:", txErr.code);
          writeFailed = true;
        }
      }

      // Delete removed
      if (removed.length > 0) {
        const ids = removed.map((r: any) => r.transaction_id);
        const { error: delErr } = await supabaseAdmin
          .from("transactions")
          .delete()
          .in("plaid_transaction_id", ids);
        if (delErr) {
          console.error("transactions delete error:", delErr.code);
          writeFailed = true;
        }
      }

      // Refresh balances
      try {
        const balRes = await fetch(`${PLAID_BASE}/accounts/balance/get`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ client_id: clientId, secret, access_token: item.access_token }),
        });
        const balData = await balRes.json();
        if (balRes.ok) {
          for (const acc of balData.accounts || []) {
            const localId = accMap.get(acc.account_id);
            if (localId && acc.balances?.current != null) {
              await supabaseAdmin
                .from("accounts")
                .update({ balance: acc.balances.current })
                .eq("id", localId);
            }
          }
        }
      } catch (e) {
        console.error("balance refresh error:", e);
      }

      if (writeFailed) {
        failedItems += 1;
        continue;
      }

      // Save new cursor + last_synced_at, only now that every change is stored
      await supabaseAdmin
        .from("plaid_items")
        .update({ cursor, last_synced_at: new Date().toISOString() })
        .eq("id", item.id);

      totalAdded += added.length;
      totalModified += modified.length;
      totalRemoved += removed.length;
    }

    return new Response(
      JSON.stringify({
        items: syncedItems,
        added: totalAdded,
        modified: totalModified,
        removed: totalRemoved,
        failed: failedItems,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("sync-plaid-transactions error:", err);
    return jsonError(500, "Internal server error");
  }
});
