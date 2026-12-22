import { createFileRoute } from "@tanstack/react-router";
import FinancialTips from "@/pages/FinancialTips";

export const Route = createFileRoute("/_app/learn/")({
  component: FinancialTips,
});
