import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/sitemap")({
  beforeLoad: () => {
    throw redirect({ to: "/internal/sitemap", replace: true });
  },
});
