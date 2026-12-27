import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Platform, Pressable, type PressableProps, Text, type TextProps, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import type { SFSymbol } from "expo-symbols";
import { symbolProps } from "@/lib/symbols";
import { font, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Weight = 4 | 5 | 6 | 7;

/** Text in Outfit. `w` picks the weight (the family, on a phone); `num` keeps digits the same width so figures do not jump. */
export function T({ w = 4, num, className, style, ...props }: TextProps & { w?: Weight; num?: boolean }) {
  return (
    <Text
      className={cn("text-[17px] text-foreground", className)}
      style={[{ fontFamily: font[w] }, num ? { fontVariant: ["tabular-nums"] } : null, style]}
      {...props}
    />
  );
}

/** The screen's own title, at the top of a tab. */
export function ScreenTitle({ children, detail }: { children: string; detail?: string }) {
  return (
    <View className="px-margin pb-item">
      <T w={7} accessibilityRole="header" className="text-[34px] leading-[41px]">
        {children}
      </T>
      {detail ? <T className="text-[15px] text-muted-foreground">{detail}</T> : null}
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <T w={6} accessibilityRole="header" className="px-margin pb-stack pt-group text-[13px] uppercase tracking-wide text-muted-foreground">
      {children}
    </T>
  );
}

/** One row of a list: the whole row is the target. */
export function Row({ className, children, ...props }: PressableProps & { children: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" className={cn("min-h-[56px] flex-row items-center gap-item px-margin py-item active:bg-secondary", className)} {...props}>
      {children}
    </Pressable>
  );
}

export function Hairline() {
  return <View className="ml-margin h-hairline bg-border" />;
}

export function Icon({ name, size = 20, color }: { name: SFSymbol; size?: number; color?: string }) {
  const c = useThemeColors();
  return <SymbolView {...symbolProps(name)} size={size} tintColor={color ?? c.mutedForeground} />;
}

export function PrimaryButton({ children, className, destructive, quiet, ...props }: PressableProps & { children: string; destructive?: boolean; quiet?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      className={cn(
        "min-h-[52px] items-center justify-center rounded-control px-inset active:opacity-80",
        quiet ? "bg-secondary" : destructive ? "bg-destructive" : "bg-primary",
        props.disabled && "opacity-50",
        className,
      )}
      {...props}
    >
      <T w={6} className={quiet ? (destructive ? "text-destructive" : "text-foreground") : destructive ? "text-destructive-foreground" : "text-primary-foreground"}>
        {children}
      </T>
    </Pressable>
  );
}

/** A progress track: how much of something is done, 0 to 1. */
export function Bar({ value, tone = "accent", label }: { value: number; tone?: "accent" | "primary"; label: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: pct }} className="h-[8px] overflow-hidden rounded-full bg-secondary">
      <View className={cn("h-[8px] rounded-full", tone === "accent" ? "bg-accent" : "bg-primary")} style={{ width: `${pct}%` }} />
    </View>
  );
}

/** A choice among a few options; the selected one is filled. */
export function Chips<V extends string>({ options, value, onChange, label }: { options: readonly V[]; value: V | null; onChange: (value: V) => void; label: string }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} className="flex-row flex-wrap gap-stack">
      {options.map((o) => {
        const selected = o === value;
        return (
          <Pressable
            key={o}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(o)}
            className={cn("min-h-[44px] justify-center rounded-full px-inset active:opacity-80", selected ? "bg-primary" : "bg-secondary")}
          >
            <T w={selected ? 6 : 4} className={cn("text-[15px]", selected ? "text-primary-foreground" : "text-foreground")}>
              {o}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Padding for a tab screen's scroll content: iPhone's tab bar insets it itself; Android and Quick view do not. */
export function useTabPadding(): { paddingTop: number; paddingBottom: number } {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  if (Platform.OS === "ios") return { paddingTop: 8, paddingBottom: 24 };
  return { paddingTop: insets.top + 12, paddingBottom: clearance + 24 };
}
