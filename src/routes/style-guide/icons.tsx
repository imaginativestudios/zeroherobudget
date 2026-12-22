import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/style-guide/icons")({
  beforeLoad: () => {
    throw redirect({ to: "/internal/style-guide/icons", replace: true });
  },
});
