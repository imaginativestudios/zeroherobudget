import { createFileRoute } from "@tanstack/react-router";
import AdminBetaCodes from "@/pages/internal/admin/AdminBetaCodes";

export const Route = createFileRoute("/admin/beta-codes")({
  component: AdminBetaCodes,
});
