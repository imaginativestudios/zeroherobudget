import { useState, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type AmountInputProps = Omit<ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  value: number;
  onValueChange: (value: number) => void;
};

/** Normalize typed text: digits and one dot, no leading zeros before a digit. */
function cleanAmount(raw: string): string {
  let text = raw.replace(/[^\d.]/g, "");
  const dot = text.indexOf(".");
  if (dot !== -1) text = text.slice(0, dot + 1) + text.slice(dot + 1).replace(/\./g, "");
  return text.replace(/^0+(?=\d)/, "");
}

/** Dollar amount field: "$" prefix, empty with placeholder "0" when 0, text kept locally while editing. */
export function AmountInput({ value, onValueChange, className, onFocus, onBlur, ...props }: AmountInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (value ? String(value) : "");

  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground" aria-hidden="true">$</span>
      <Input
        {...props}
        type="text"
        inputMode="decimal"
        placeholder="0"
        value={shown}
        className={cn("pl-7 placeholder:text-muted-foreground/50", className)}
        onFocus={(e) => {
          setDraft(value ? String(value) : "");
          e.currentTarget.select();
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setDraft(null);
          onBlur?.(e);
        }}
        onChange={(e) => {
          const text = cleanAmount(e.target.value);
          setDraft(text);
          onValueChange(parseFloat(text) || 0);
        }}
      />
    </div>
  );
}
