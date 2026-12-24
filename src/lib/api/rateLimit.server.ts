// Durable rate limiting for the app's metered server endpoints. The same
// counters (public.rate_limits) are used by supabase/functions/_shared/rateLimit.ts.
//
// The in-memory Map that categorize-transaction used lives inside a single
// isolate. Supabase runs many isolates concurrently and recycles them freely,
// so that counter reset constantly and barely limited anything -- and
// faq-chat, draft-budget, subscribe-waitlist and redeem-beta-code had no limit
// at all. Four of those cost money per call.
//
// State lives in public.rate_limits and is incremented by the SECURITY DEFINER
// function public.check_rate_limit (see
// docs/review/2026-11-28-rate-limits.sql), which does the increment and the
// comparison in one atomic statement, so concurrent callers cannot race past
// the limit.
//
// FAILS OPEN. If the database is unreachable, or the SQL above has not been
// applied yet, requests are allowed and the reason is logged. A rate limiter
// that takes the product down when its backing store hiccups is worse than the
// burst it prevents -- but it does mean this is inert until that SQL is run.

import { createClient, env } from "./http.server";

export interface RateLimitRule {
  /** Namespace for the counter, e.g. "faq-chat". */
  bucket: string;
  /** Requests permitted per window. */
  max: number;
  /** Window length in seconds. */
  windowSeconds: number;
}

export interface RateLimitVerdict {
  allowed: boolean;
  /** Seconds until the window rolls over. Only meaningful when denied. */
  retryAfter: number;
}

/**
 * Identify the caller: their user id when we have one, otherwise their IP.
 *
 * x-forwarded-for is attacker-controllable in general, but the hosting
 * proxy appends the real peer address last, so the final entry is the one to
 * trust. Falling back to a single shared bucket would let one abuser lock out
 * everyone, so unknown callers get their own bucket keyed on the raw header.
 */
export function callerIdentity(req: Request, userId?: string | null): string {
  if (userId) return `user:${userId}`;
  const forwarded = req.headers.get("x-forwarded-for") ?? "";
  const parts = forwarded.split(",").map((p) => p.trim()).filter(Boolean);
  const ip = parts[parts.length - 1] ?? null;
  return `ip:${ip ?? req.headers.get("cf-connecting-ip") ?? "unknown"}`;
}

export async function checkRateLimit(
  rule: RateLimitRule,
  identifier: string,
): Promise<RateLimitVerdict> {
  const url = env("SUPABASE_URL");
  const serviceRoleKey = env("SUPABASE_SERVICE_ROLE_KEY");

  if (!url || !serviceRoleKey) {
    console.error(
      `[rateLimit] ${rule.bucket}: missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY; allowing request`,
    );
    return { allowed: true, retryAfter: 0 };
  }

  try {
    const admin = createClient(url, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const { data, error } = await admin.rpc("check_rate_limit", {
      p_bucket: rule.bucket,
      p_identifier: identifier,
      p_max: rule.max,
      p_window_seconds: rule.windowSeconds,
    });

    if (error) {
      console.error(
        `[rateLimit] ${rule.bucket}: check_rate_limit failed (${error.message}); allowing request. ` +
          `If this says the function does not exist, apply docs/review/2026-11-28-rate-limits.sql.`,
      );
      return { allowed: true, retryAfter: 0 };
    }

    // The function returns a single row; supabase-js surfaces it as an array.
    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row.allowed !== "boolean") {
      console.error(`[rateLimit] ${rule.bucket}: unexpected response shape; allowing request`);
      return { allowed: true, retryAfter: 0 };
    }

    return { allowed: row.allowed, retryAfter: Number(row.retry_after) || 0 };
  } catch (err) {
    console.error(
      `[rateLimit] ${rule.bucket}: ${err instanceof Error ? err.message : String(err)}; allowing request`,
    );
    return { allowed: true, retryAfter: 0 };
  }
}

/** Standard 429 for a denied request. */
export function tooManyRequests(
  verdict: RateLimitVerdict,
  corsHeaders: Record<string, string>,
  message = "Too many requests. Please wait a moment and try again.",
): Response {
  return new Response(
    JSON.stringify({ error: message, retryAfter: verdict.retryAfter }),
    {
      status: 429,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Retry-After": String(verdict.retryAfter),
      },
    },
  );
}
