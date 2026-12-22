import { useNavigate } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { clearDemoData } from "@/lib/demoDataLoader";

/** Slim bar shown while signed-out visitors explore sample data. */
export function DemoModeBar() {
  const navigate = useNavigate();
  return (
    <div
      role="region"
      aria-label="Demo mode"
      className="mb-4 flex flex-col gap-2 rounded-lg border border-primary/20 bg-primary/5 px-4 py-2 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm font-medium text-foreground">You're exploring sample data.</p>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => navigate("/onboarding")} className="min-h-[44px] sm:min-h-0 flex-1 sm:flex-none">
          Start my own plan
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="min-h-[44px] sm:min-h-0 flex-1 sm:flex-none"
          onClick={() => {
            clearDemoData();
            navigate("/");
          }}
        >
          Exit demo
        </Button>
      </div>
    </div>
  );
}
