import * as React from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

export interface CurrencyInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  prefix?: string | undefined;
  suffix?: string | undefined;
  variant?: 'default' | 'debt' | 'expense' | undefined;
}

const CurrencyInput = React.forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ className, prefix, suffix, variant = 'default', value, onFocus, onBlur, placeholder, step, ...props }, ref) => {
    const [isFocused, setIsFocused] = React.useState(false);
    
    // Determine if field has a meaningful value
    const hasValue = value !== undefined && value !== '' && value !== '0';
    
    // Smart step defaults: $1 for currency, 0.1 for percentages
    const defaultStep = suffix === '%' ? 0.1 : 1;
    const actualStep = step ?? defaultStep;
    
    const variantClasses = {
      default: '',
      debt: 'border-purple-500/30 focus-within:border-purple-500 focus-within:ring-purple-500/20',
      expense: 'border-blue-500/30 focus-within:border-blue-500 focus-within:ring-blue-500/20',
    };

    return (
      <div 
        className={cn(
          "flex h-11 sm:h-10 w-full items-center rounded-xl border border-input/50 bg-muted/30 ring-offset-background transition-all duration-200",
          "hover:border-border hover:bg-muted/50",
          "focus-within:bg-background focus-within:border-primary/50",
          "focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary/30 focus-within:ring-offset-0",
          variantClasses[variant],
          className
        )}
      >
        {prefix && (
          <span 
            className={cn(
              "pl-3 select-none pointer-events-none transition-colors",
              hasValue || isFocused 
                ? "text-foreground" 
                : "text-muted-foreground/50"
            )}
          >
            {prefix}
          </span>
        )}
        <Input
          type="number"
          inputMode="decimal"
          ref={ref}
          value={value}
          step={actualStep}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          className={cn(
            "h-full sm:h-full min-w-0 rounded-none border-0 bg-transparent",
            "hover:border-0 hover:bg-transparent",
            "focus-visible:rounded-none focus-visible:border-0 focus-visible:bg-transparent focus-visible:outline-hidden focus-visible:ring-0 focus-visible:ring-offset-0",
            prefix && "pl-1",
            suffix && "pr-1"
          )}
          // Clear placeholder on focus so only the $ or % remains
          placeholder={isFocused ? undefined : placeholder}
          {...props}
        />
        {suffix && (
          <span 
            className={cn(
              "pr-3 select-none pointer-events-none transition-colors",
              hasValue || isFocused 
                ? "text-foreground" 
                : "text-muted-foreground/50"
            )}
          >
            {suffix}
          </span>
        )}
      </div>
    );
  }
);

CurrencyInput.displayName = "CurrencyInput";

export { CurrencyInput };
