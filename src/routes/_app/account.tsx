import { createFileRoute } from "@tanstack/react-router";
import AccountSettings from "@/pages/AccountSettings";

export const Route = createFileRoute("/_app/account")({
  component: AccountSettings,
});
