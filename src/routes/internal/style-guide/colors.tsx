import { createFileRoute } from "@tanstack/react-router";
import ColorPaletteGuide from "@/pages/internal/ColorPaletteGuide";

export const Route = createFileRoute("/internal/style-guide/colors")({
  component: ColorPaletteGuide,
});
