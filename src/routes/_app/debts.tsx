import { createFileRoute } from "@tanstack/react-router";
import { DebtSnowball } from "@/pages/DebtSnowball";

export const Route = createFileRoute("/_app/debts")({
  component: DebtSnowball,
});
