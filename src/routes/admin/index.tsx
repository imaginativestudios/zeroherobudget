import { createFileRoute } from "@tanstack/react-router";
import AdminHub from "@/pages/internal/admin/AdminHub";

export const Route = createFileRoute("/admin/")({
  component: AdminHub,
});
