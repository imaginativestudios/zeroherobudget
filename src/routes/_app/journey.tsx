import { createFileRoute } from "@tanstack/react-router";
import Journey from "@/pages/Journey";

export const Route = createFileRoute("/_app/journey")({
  component: Journey,
});
