import { router } from "expo-router";
import { SectionList, View } from "react-native";

import { TabActionFab } from "@/components/tab-action";
import { Hairline, PrimaryButton, Row, ScreenTitle, T, useTabPadding } from "@/components/zh/ui";
import { dayKey, dayLabel, money } from "@/lib/format";
import { readable } from "@/lib/layout";
import type { Txn } from "@/lib/plan";
import { useData } from "@/lib/store";
import { tabAction } from "@/lib/tabs";

export default function TransactionsScreen() {
  const data = useData();
  const pad = useTabPadding();
  const byDay = new Map<string, Txn[]>();
  for (const t of [...data.transactions].sort((a, b) => b.date.localeCompare(a.date))) {
    const key = dayKey(new Date(t.date));
    byDay.set(key, [...(byDay.get(key) ?? []), t]);
  }
  const sections = [...byDay].map(([key, items]) => ({ title: dayLabel(key), data: items }));

  return (
    <View className="flex-1 bg-background">
      <SectionList<Txn, { title: string; data: Txn[] }>
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[readable, pad]}
        sections={sections}
        keyExtractor={(t) => t.id}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={<ScreenTitle>Transactions</ScreenTitle>}
        ListEmptyComponent={
          <View className="gap-inset px-margin pt-inset">
            <T className="text-muted-foreground">What you spend and earn shows here, newest first.</T>
            <PrimaryButton onPress={() => router.push("/transaction")}>Add a transaction</PrimaryButton>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <T w={6} accessibilityRole="header" className="px-margin pb-stack pt-group text-[13px] uppercase tracking-wide text-muted-foreground">
            {section.title}
          </T>
        )}
        ItemSeparatorComponent={Hairline}
        renderItem={({ item }) => (
          <Row onPress={() => router.push({ pathname: "/transaction", params: { id: item.id } })} accessibilityLabel={`${item.description}, ${item.category}, ${money(item.amount)}`}>
            <View className="flex-1">
              <T numberOfLines={1}>{item.description}</T>
              <T className="text-[15px] text-muted-foreground" numberOfLines={1}>
                {item.category}
              </T>
            </View>
            <T num w={5} className={item.kind === "income" ? "text-primary" : undefined}>
              {item.kind === "income" ? "+" : ""}
              {money(item.amount)}
            </T>
          </Row>
        )}
      />
      <TabActionFab action={tabAction} />
    </View>
  );
}
