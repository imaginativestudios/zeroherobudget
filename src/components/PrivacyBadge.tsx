import { Shield } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { cn } from "@/lib/utils";

interface PrivacyBadgeProps {
  className?: string | undefined;
  variant?: "default" | "compact" | undefined;
}

export function PrivacyBadge({ className, variant = "default" }: PrivacyBadgeProps) {
  if (variant === "compact") {
    return (
      <Link 
        to="/data-privacy" 
        className={cn(
          "inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors",
          className
        )}
      >
        <Shield className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Privacy &amp; your data</span>
      </Link>
    );
  }

  return (
    <div className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}>
      <Shield className="h-4 w-4 text-primary" aria-hidden="true" />
      <span>Your account data syncs across devices</span>
      <Link 
        to="/data-privacy" 
        className="text-primary hover:underline text-xs"
      >
        Learn more
      </Link>
    </div>
  );
}
