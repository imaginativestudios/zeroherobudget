import { createFileRoute } from "@tanstack/react-router";
import DebtPayoffCalculator from "@/pages/DebtPayoffCalculator";

export const Route = createFileRoute("/debt-payoff-calculator")({
  component: DebtPayoffCalculator,
});
