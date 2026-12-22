import { Link, useSearchParams } from "@/lib/router-compat";
import { ArrowLeft } from "lucide-react";

// Titles match the Getting Started checklist tasks (by task id).
const TASK_TITLES: Record<string, string> = {
  income: "Set your income",
  expense: "Set up your budget",
  debt: "Track a debt",
  moat: "Start your emergency fund",
  wealth: "Explore high-yield savings",
  transaction: "Record a transaction",
  bank: "Link a bank account",
  investing: "Start investing",
};

/** Slim bar on pages opened from the checklist (?from=checklist); gone once the person leaves the page. */
export function ChecklistReturnBar() {
  const [params] = useSearchParams();
  if (params.get("from") !== "checklist") return null;
  const title = TASK_TITLES[params.get("task") ?? ""];
  return (
    <div
      role="region"
      aria-label="Setup progress"
      className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-border bg-white px-4 py-2 dark:bg-card"
    >
      <p className="min-w-0 truncate text-sm text-foreground">
        <span className="font-medium">Setup:</span> {title ?? "Getting started"}
      </p>
      <Link
        to="/dashboard#getting-started"
        className="inline-flex min-h-[44px] shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline underline-offset-4 rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to checklist
      </Link>
    </div>
  );
}
