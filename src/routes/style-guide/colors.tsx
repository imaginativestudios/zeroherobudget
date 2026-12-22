import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/style-guide/colors")({
  beforeLoad: () => {
    throw redirect({ to: "/internal/style-guide/colors", replace: true });
  },
});
