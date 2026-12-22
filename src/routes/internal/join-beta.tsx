import { createFileRoute } from "@tanstack/react-router";
import JoinBeta from "@/pages/internal/JoinBeta";

export const Route = createFileRoute("/internal/join-beta")({
  component: JoinBeta,
});
