import { createFileRoute } from "@tanstack/react-router";
import Wealth from "@/pages/Wealth";

export const Route = createFileRoute("/_app/wealth")({
  component: Wealth,
});
