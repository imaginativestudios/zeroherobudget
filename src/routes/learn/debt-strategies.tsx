import { createFileRoute } from "@tanstack/react-router";
import DebtStrategiesGuide from "@/pages/DebtStrategiesGuide";

export const Route = createFileRoute("/learn/debt-strategies")({
  component: DebtStrategiesGuide,
});
