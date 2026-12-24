// Shared plumbing for the app's own server endpoints (src/routes/api/*).
// Each endpoint authenticates the caller itself from the Authorization header.
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/** Responses are per-caller, so they are never cached. */
export const NO_STORE: Record<string, string> = { "Cache-Control": "no-store" };

export function env(name: string): string | undefined {
  return process.env[name];
}

// New-style Supabase keys are opaque strings, not JWTs: they go in `apikey`
// only, never as a bearer token.
function keyedFetch(key: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) new Headers(init.headers).forEach((value, name) => headers.set(name, value));
    if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };
}

interface ClientOptions {
  global?: { headers?: Record<string, string> };
  auth?: { persistSession?: boolean };
}

/** Request-scoped Supabase client; never keeps a session between requests. */
export function createClient(url: string, key: string, options: ClientOptions = {}) {
  return createSupabaseClient(url, key, {
    global: { headers: options.global?.headers ?? {}, fetch: keyedFetch(key) },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

/** The token from an `Authorization: Bearer <token>` header. */
export function bearerToken(authHeader: string): string {
  return authHeader.replace(/^Bearer\s+/i, "");
}

const ALLOWED_ORIGINS = [
  "https://zeroherobudget.com",
  "https://www.zeroherobudget.com",
  "https://zeroherobudget.lovable.app",
  "https://ukpejgrghpewwdfztryg.lovableproject.com",
];

/** Only these origins may be used to build return links. */
export function isAllowedOrigin(origin: string | null): boolean {
  return origin !== null && ALLOWED_ORIGINS.includes(origin);
}

export function plaidBase(): string {
  const plaidEnv = (env("PLAID_ENV") || "sandbox").toLowerCase();
  return plaidEnv === "production"
    ? "https://production.plaid.com"
    : plaidEnv === "development"
      ? "https://development.plaid.com"
      : "https://sandbox.plaid.com";
}
