import { router } from "expo-router";
import { SectionList, View } from "react-native";

import { Bar, Hairline, Icon, Row, ScreenTitle, T, useTabPadding } from "@/components/zh/ui";
import { groupOf, groups } from "@/lib/categories";
import { money } from "@/lib/format";
import { readable } from "@/lib/layout";
import { type Line, summarize } from "@/lib/plan";
import { useData } from "@/lib/store";
import { useThemeColors } from "@/lib/theme";

const monthName = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });

export default function BudgetScreen() {
  const data = useData();
  const pad = useTabPadding();
  const c = useThemeColors();
  const s = summarize(data);
  const sections = groups
    .map((g) => ({ title: g.name, data: data.lines.filter((l) => groupOf(l.category, l.is_income) === g.name) }))
    .filter((section) => section.data.length > 0);
  const over = s.planned - s.income;

  return (
    <SectionList<Line, { title: string; data: Line[] }>
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[readable, pad]}
      sections={sections}
      keyExtractor={(l) => l.id}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={
        <View>
          <ScreenTitle detail={monthName.format(new Date())}>Budget</ScreenTitle>
          <View className="gap-stack px-margin pt-stack">
            <View className="flex-row items-baseline justify-between">
              <T num w={7} className="text-[28px] leading-[34px]">
                {over > 0 ? money(over) : money(s.leftover)}
              </T>
              <T className="text-[15px] text-muted-foreground">{over > 0 ? "over your income" : "left to assign"}</T>
            </View>
            <Bar value={s.income > 0 ? s.planned / s.income : 0} tone="primary" label="Share of income assigned" />
            <T num className="text-[15px] text-muted-foreground">
              {money(s.planned)} planned of {money(s.income)} income
            </T>
          </View>
        </View>
      }
      renderSectionHeader={({ section }) => {
        const total = section.data.reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
        return (
          <View className="flex-row items-baseline justify-between px-margin pb-stack pt-group">
            <T w={6} accessibilityRole="header" className="text-[13px] uppercase tracking-wide text-muted-foreground">
              {section.title}
            </T>
            <T num w={6} className="text-[13px] text-muted-foreground">
              {money(total)}
            </T>
          </View>
        );
      }}
      ItemSeparatorComponent={Hairline}
      renderItem={({ item }) => (
        <Row onPress={() => router.push({ pathname: "/line", params: { id: item.id } })} accessibilityLabel={`${item.name}, ${money(item.amount)}`}>
          <T className="flex-1" numberOfLines={1}>
            {item.name}
          </T>
          <T num w={5}>
            {money(item.amount)}
          </T>
        </Row>
      )}
      ListFooterComponent={
        <View className="pt-group">
          <Row onPress={() => router.push("/line")}>
            <Icon name="plus.circle.fill" size={24} color={c.primary} />
            <T w={6} className="flex-1 text-primary">
              Add a budget item
            </T>
          </Row>
        </View>
      }
    />
  );
}
