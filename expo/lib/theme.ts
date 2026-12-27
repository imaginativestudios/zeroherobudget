import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f4faf9",
    foreground: "#111817",
    card: "#ffffff",
    cardForeground: "#111817",
    primary: "#0f756d",
    primaryForeground: "#ffffff",
    secondary: "#e5eeed",
    secondaryForeground: "#111817",
    muted: "#e9f1f0",
    mutedForeground: "#546866",
    destructive: "#be1b1b",
    destructiveForeground: "#ffffff",
    border: "#d8e4e2",
    input: "#e5eeed",
    accent: "#f4a259",
    accentForeground: "#093f3b",
  },
  dark: {
    background: "#050c18",
    foreground: "#f4f8fa",
    card: "#0e1728",
    cardForeground: "#f4f8fa",
    primary: "#34beb1",
    primaryForeground: "#031614",
    secondary: "#1a263a",
    secondaryForeground: "#f4f8fa",
    muted: "#162134",
    mutedForeground: "#98a7ba",
    destructive: "#f87171",
    destructiveForeground: "#280606",
    border: "#212e44",
    input: "#1a263a",
    accent: "#f4a259",
    accentForeground: "#092826",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};

// Outfit, the website's face, by weight: React Native picks a custom font by family name, not fontWeight.
export const font = { 4: "Outfit_400Regular", 5: "Outfit_500Medium", 6: "Outfit_600SemiBold", 7: "Outfit_700Bold" } as const;
