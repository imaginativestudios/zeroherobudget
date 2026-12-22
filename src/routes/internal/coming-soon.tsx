import { createFileRoute } from "@tanstack/react-router";
import ComingSoon from "@/pages/internal/ComingSoon";

export const Route = createFileRoute("/internal/coming-soon")({
  component: ComingSoon,
});
