import { createFileRoute } from "@tanstack/react-router";
import { SubscriptionsReport } from "@/pages/reports/SubscriptionsReport";

export const Route = createFileRoute("/_app/reports/subscriptions")({
  component: SubscriptionsReport,
});
