import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, type TextInputProps, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { readable } from "@/lib/layout";
import { font, useThemeColors } from "@/lib/theme";

import { T } from "./ui";

/** A sheet that holds fields: the keyboard never covers them, and a tap on a button lands while it is up. */
export function FormScreen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[readable, { padding: 20, paddingBottom: insets.bottom + 32, gap: 20 }]}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Field({ label, error, prefix, suffix, ...props }: TextInputProps & { label: string; error?: string | null; prefix?: string; suffix?: string }) {
  const c = useThemeColors();
  return (
    <View className="gap-stack">
      <T w={5} className="text-[15px] text-muted-foreground">
        {label}
      </T>
      <View className="min-h-[52px] flex-row items-center rounded-control bg-input px-inset">
        {prefix ? <T className="pr-inline text-muted-foreground">{prefix}</T> : null}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={c.mutedForeground}
          className="min-h-[52px] flex-1 text-[17px] text-foreground"
          style={{ fontFamily: font[4] }}
          {...props}
        />
        {suffix ? <T className="pl-inline text-muted-foreground">{suffix}</T> : null}
      </View>
      {error ? <T className="text-[15px] text-destructive">{error}</T> : null}
    </View>
  );
}

export function FieldGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="gap-stack">
      <T w={5} className="text-[15px] text-muted-foreground">
        {label}
      </T>
      {children}
    </View>
  );
}
