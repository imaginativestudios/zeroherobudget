import { createFileRoute } from "@tanstack/react-router";
import { Transactions } from "@/pages/Transactions";

export const Route = createFileRoute("/_app/transactions")({
  component: Transactions,
});
