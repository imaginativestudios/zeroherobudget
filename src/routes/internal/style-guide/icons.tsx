import { createFileRoute } from "@tanstack/react-router";
import IconStyleGuide from "@/pages/internal/IconStyleGuide";

export const Route = createFileRoute("/internal/style-guide/icons")({
  component: IconStyleGuide,
});
