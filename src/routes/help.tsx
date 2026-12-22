import { createFileRoute } from "@tanstack/react-router";
import HelpSupport from "@/pages/HelpSupport";

export const Route = createFileRoute("/help")({
  component: HelpSupport,
});
