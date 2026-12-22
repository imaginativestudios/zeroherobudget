import { createFileRoute } from "@tanstack/react-router";
import { NetWorthReport } from "@/pages/reports/NetWorthReport";

export const Route = createFileRoute("/_app/reports/net-worth")({
  component: NetWorthReport,
});
