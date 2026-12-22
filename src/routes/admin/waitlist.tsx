import { createFileRoute } from "@tanstack/react-router";
import AdminWaitlist from "@/pages/internal/admin/AdminWaitlist";

export const Route = createFileRoute("/admin/waitlist")({
  component: AdminWaitlist,
});
