// US-only rule, decided from the visitor's address. Uses ipwho.is (no API key).
import { clientIp } from "./clientIp.server";

export interface GeoResult {
  ip: string | null;
  country: string | null; // ISO-2
  allowed: boolean;
  reason?: string;
}

const ALLOWED_COUNTRIES = new Set(["US"]);

export async function checkCountry(req: Request): Promise<GeoResult> {
  const ip = clientIp(req);
  if (!ip) {
    // The published host always supplies the address, so a request without one
    // is refused. Only the local development server, which has no such proxy
    // in front of it, lets the request through.
    if (import.meta.env.DEV) return { ip: null, country: null, allowed: true, reason: "dev-no-ip" };
    return { ip: null, country: null, allowed: false, reason: "no-ip" };
  }

  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}?fields=country_code,success`);
    const data = (await res.json()) as { country_code?: string | null };
    const country: string | null = data?.country_code ?? null;
    const allowed = !!country && ALLOWED_COUNTRIES.has(country);
    return allowed ? { ip, country, allowed } : { ip, country, allowed, reason: "country-not-allowed" };
  } catch {
    // Fail-open for availability would let non-US in; fail-closed blocks legit US.
    // We fail-open here to avoid false negatives on geo provider hiccups.
    return { ip, country: null, allowed: true, reason: "geo-lookup-failed" };
  }
}
