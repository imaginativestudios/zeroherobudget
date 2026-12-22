import { createFileRoute } from "@tanstack/react-router";
import DataManagement from "@/pages/DataManagement";

export const Route = createFileRoute("/_app/data")({
  component: DataManagement,
});
