import { createFileRoute } from "@tanstack/react-router";
import PlaidOAuth from "@/pages/PlaidOAuth";

export const Route = createFileRoute("/plaid-oauth")({
  component: PlaidOAuth,
});
