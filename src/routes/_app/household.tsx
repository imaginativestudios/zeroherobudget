import { createFileRoute } from "@tanstack/react-router";
import { Household } from "@/pages/Household";

export const Route = createFileRoute("/_app/household")({
  component: Household,
});
