import { createFileRoute } from "@tanstack/react-router";

// Called by the app; the handler checks the caller itself.
export const Route = createFileRoute("/api/create-checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => (await import("@/lib/api/createCheckout.server")).handle(request),
    },
  },
});
