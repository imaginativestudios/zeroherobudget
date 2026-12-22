import { createFileRoute } from "@tanstack/react-router";
import { AvailableForDebtReport } from "@/pages/reports/AvailableForDebtReport";

export const Route = createFileRoute("/_app/reports/available")({
  component: AvailableForDebtReport,
});
