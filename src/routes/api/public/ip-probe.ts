import { createFileRoute } from "@tanstack/react-router";

// TEMPORARY diagnostic: reports which visitor-address headers the published
// host supplies, as hashes only. Requires a one-off key; remove after the check.
const KEY_HASH = "8341451dae4b587b8348ca24bebb2e973d71ab52dcf5e485c8400646f67117e3";

async function sha(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const Route = createFileRoute("/api/public/ip-probe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = request.headers.get("x-probe-key") ?? "";
        if ((await sha(key)) !== KEY_HASH) return new Response("Not found", { status: 404 });
        const names = ["cf-connecting-ip", "x-real-ip", "x-forwarded-for", "true-client-ip", "cf-ipcountry", "x-client-ip", "forwarded"];
        const headers: Record<string, unknown> = {};
        for (const name of names) {
          const value = request.headers.get(name);
          if (value === null) continue;
          const parts = value.split(",").map((p) => p.trim());
          headers[name] = name === "cf-ipcountry" ? value : { count: parts.length, hashes: await Promise.all(parts.map(async (p) => (await sha(p)).slice(0, 12))) };
        }
        const cf = (request as unknown as { cf?: { country?: string } }).cf;
        return new Response(JSON.stringify({ headers, cfCountry: cf?.country ?? null, allHeaderNames: Array.from(request.headers.keys()) }), {
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      },
    },
  },
});
