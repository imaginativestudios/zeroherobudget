import { createFileRoute } from "@tanstack/react-router";
import SubscriptionStatus from "@/pages/SubscriptionStatus";

export const Route = createFileRoute("/_app/subscription")({
  component: SubscriptionStatus,
});
