const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/** Generate 256 bits of URL-safe randomness for a single-use email link. */
export function createWaitlistConfirmationToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function isWaitlistConfirmationToken(token: string): boolean {
  return TOKEN_PATTERN.test(token);
}

/** Only the SHA-256 digest is stored, so a database read cannot reveal links. */
export async function hashWaitlistConfirmationToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(
    new Uint8Array(digest),
    (byte) => byte.toString(16).padStart(2, "0"),
  ).join("");
}
