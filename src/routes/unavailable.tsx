import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/unavailable")({
  beforeLoad: () => {
    throw redirect({ to: "/internal/unavailable", replace: true });
  },
});
