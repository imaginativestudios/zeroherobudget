import * as React from "react";
import { cn } from "@/lib/utils";
import { CurrencyInput } from "@/components/ui/currency-input";

export interface EditableValueProps {
  value: number;
  onChange: (value: number) => void;
  prefix?: string | undefined;
  suffix?: string | undefined;
  formatDisplay?: ((value: number) => string) | undefined;
  className?: string | undefined;
  inputClassName?: string | undefined;
  min?: number | undefined;
  max?: number | undefined;
  step?: number | undefined;
  "aria-label"?: string;
}

const EditableValue = ({ 
  value, 
  onChange, 
  prefix, 
  suffix, 
  formatDisplay, 
  className,
  inputClassName,
  min,
  max,
  step,
  "aria-label": ariaLabel,
}: EditableValueProps) => {
  const [isEditing, setIsEditing] = React.useState(false);
  const [editValue, setEditValue] = React.useState(value.toString());
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Sync editValue when external value changes
  React.useEffect(() => {
    if (!isEditing) {
      setEditValue(value.toString());
    }
  }, [value, isEditing]);

  React.useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    const parsed = parseFloat(editValue);
    if (!isNaN(parsed) && parsed !== value) {
      onChange(parsed);
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    }
    if (e.key === 'Escape') {
      setEditValue(value.toString());
      setIsEditing(false);
    }
  };

  const displayValue = formatDisplay 
    ? formatDisplay(value) 
    : `${prefix || ''}${value}${suffix || ''}`;

  if (isEditing) {
    return (
      <CurrencyInput
        ref={inputRef}
        prefix={prefix}
        suffix={suffix}
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        className={cn("w-28", inputClassName)}
        min={min}
        max={max}
        step={step}
        aria-label={ariaLabel || `Edit value: ${displayValue}`}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setEditValue(value.toString());
        setIsEditing(true);
      }}
      className={cn(
        "inline-flex h-11 sm:h-10 max-w-full items-center rounded-xl border border-input/50 bg-muted/30 px-4 py-2",
        "text-left text-base font-semibold text-foreground md:text-sm cursor-text transition-all duration-200",
        "hover:border-border hover:bg-muted/50 focus-visible:bg-background focus-visible:border-primary/50",
        "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/30 focus-visible:ring-offset-0",
        className
      )}
      aria-label={ariaLabel || `Edit value: ${displayValue}. Click to edit.`}
    >
      {displayValue}
    </button>
  );
};

EditableValue.displayName = "EditableValue";

export { EditableValue };
