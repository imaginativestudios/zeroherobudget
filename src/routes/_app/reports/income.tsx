import { createFileRoute } from "@tanstack/react-router";
import { IncomeReport } from "@/pages/reports/IncomeReport";

export const Route = createFileRoute("/_app/reports/income")({
  component: IncomeReport,
});
