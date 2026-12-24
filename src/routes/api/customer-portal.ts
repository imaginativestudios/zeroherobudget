import { createFileRoute } from "@tanstack/react-router";

// Called by the app with the signed-in user's token; the handler checks it.
export const Route = createFileRoute("/api/customer-portal")({
  server: {
    handlers: {
      POST: async ({ request }) => (await import("@/lib/api/customerPortal.server")).handle(request),
    },
  },
});
