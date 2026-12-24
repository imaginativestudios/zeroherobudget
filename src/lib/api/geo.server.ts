// US-only rule, decided from the visitor's address.
//
// The published host labels every request with the visitor's country
// (`cf-ipcountry`) and replaces any value a caller sends, so that is the
// answer. Checked live on 2026-12-24: the ipwho.is lookup the backend function
// used returns no country when called from the published host, which would
// have turned every visitor away. It remains only as the fallback for requests
// that arrive without the label (local development).
import { clientIp } from "./clientIp.server";

export interface GeoResult {
  ip: string | null;
  country: string | null; // ISO-2
  allowed: boolean;
  reason?: string;
}

const ALLOWED_COUNTRIES = new Set(["US"]);

/** The host's two-letter country label; "XX" and other placeholders mean unknown. */
export function hostCountry(req: Request): string | null {
  const code = req.headers.get("cf-ipcountry")?.trim().toUpperCase();
  return code && /^[A-Z]{2}$/.test(code) && code !== "XX" ? code : null;
}

function verdict(ip: string, country: string | null): GeoResult {
  const allowed = !!country && ALLOWED_COUNTRIES.has(country);
  return allowed ? { ip, country, allowed } : { ip, country, allowed, reason: "country-not-allowed" };
}

export async function checkCountry(req: Request): Promise<GeoResult> {
  const ip = clientIp(req);
  if (!ip) {
    // The published host always supplies the address, so a request without one
    // is refused. Only the local development server, which has no such proxy
    // in front of it, lets the request through.
    if (import.meta.env.DEV) return { ip: null, country: null, allowed: true, reason: "dev-no-ip" };
    return { ip: null, country: null, allowed: false, reason: "no-ip" };
  }

  const labelled = hostCountry(req);
  if (labelled) return verdict(ip, labelled);

  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}?fields=country_code,success`);
    const data = (await res.json()) as { country_code?: string | null };
    return verdict(ip, data?.country_code ?? null);
  } catch {
    // Fail-open for availability would let non-US in; fail-closed blocks legit US.
    // We fail-open here to avoid false negatives on geo provider hiccups.
    return { ip, country: null, allowed: true, reason: "geo-lookup-failed" };
  }
}
