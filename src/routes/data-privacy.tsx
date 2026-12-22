import { createFileRoute } from "@tanstack/react-router";
import DataPrivacyFAQ from "@/pages/DataPrivacyFAQ";

export const Route = createFileRoute("/data-privacy")({
  component: DataPrivacyFAQ,
});
