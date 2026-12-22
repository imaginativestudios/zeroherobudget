import { createFileRoute } from "@tanstack/react-router";
import Unavailable from "@/pages/internal/Unavailable";

export const Route = createFileRoute("/internal/unavailable")({
  component: Unavailable,
});
