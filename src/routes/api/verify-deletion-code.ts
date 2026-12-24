import { createFileRoute } from "@tanstack/react-router";

// Called by the app with the signed-in user's token; the handler checks it.
export const Route = createFileRoute("/api/verify-deletion-code")({
  server: {
    handlers: {
      POST: async ({ request }) => (await import("@/lib/api/verifyDeletionCode.server")).handle(request),
    },
  },
});
