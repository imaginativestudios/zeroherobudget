import { createFileRoute } from "@tanstack/react-router";
import SiteMap from "@/pages/internal/SiteMap";

export const Route = createFileRoute("/internal/sitemap")({
  component: SiteMap,
});
