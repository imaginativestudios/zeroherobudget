import { router } from "expo-router";
import { FlatList, View } from "react-native";

import { SegmentedControl } from "@/components/native";
import { Bar, Icon, Row, ScreenTitle, T, useTabPadding } from "@/components/zh/ui";
import { money, percent } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { summarize } from "@/lib/plan";
import { paymentLabel } from "@/lib/shared/debtTypes";
import type { PayoffStrategy } from "@/lib/shared/strategyTarget";
import { update, useData } from "@/lib/store";
import { useThemeColors } from "@/lib/theme";

const reasons: Record<PayoffStrategy, string> = {
  Snowball: "Smallest balance first, for quick wins.",
  Avalanche: "Highest interest rate first, for the least interest.",
};

export default function DebtsScreen() {
  const data = useData();
  const pad = useTabPadding();
  const c = useThemeColors();
  const s = summarize(data);
  const order = new Map(s.plan.priorityOrder.map((p) => [p.id, p]));
  // Debts still owed in the order the strategy pays them, then the ones already paid off.
  const rows = [...data.debts].sort((a, b) => (order.get(a.id)?.priority ?? 999) - (order.get(b.id)?.priority ?? 999));

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[readable, pad]}
      data={rows}
      keyExtractor={(d) => d.id}
      ListHeaderComponent={
        <View>
          <ScreenTitle detail={data.debts.length ? `${money(s.owed)} owed` : undefined}>Debt strategy</ScreenTitle>
          {data.debts.length ? (
            <View className="gap-stack px-margin pb-item pt-stack">
              <SegmentedControl<PayoffStrategy>
                options={[
                  { label: "Snowball", value: "Snowball" },
                  { label: "Avalanche", value: "Avalanche" },
                ]}
                value={data.strategy}
                onChange={(strategy) => {
                  tick();
                  update((d) => ({ ...d, strategy }));
                }}
              />
              <T className="text-[15px] text-muted-foreground">{reasons[data.strategy]}</T>
            </View>
          ) : (
            <T className="px-margin pt-stack text-muted-foreground">Add what you owe and Zero Hero works out the order to pay it and the date you finish.</T>
          )}
        </View>
      }
      renderItem={({ item }) => {
        const p = order.get(item.id);
        const start = Math.max(item._orig ?? item.balance, item.balance);
        const paid = item.balance <= 0;
        return (
          <Row onPress={() => router.push({ pathname: "/debt", params: { id: item.id } })} className="items-start py-inset" accessibilityLabel={`${item.name}, ${money(item.balance)} left`}>
            <View className={paid ? "h-[32px] w-[32px] items-center justify-center rounded-full bg-primary" : p?.priority === 1 ? "h-[32px] w-[32px] items-center justify-center rounded-full bg-accent" : "h-[32px] w-[32px] items-center justify-center rounded-full bg-secondary"}>
              {paid ? (
                <Icon name="checkmark" size={16} color={c.primaryForeground} />
              ) : (
                <T w={6} num className={p?.priority === 1 ? "text-[15px] text-accent-foreground" : "text-[15px]"}>
                  {p?.priority ?? ""}
                </T>
              )}
            </View>
            <View className="flex-1 gap-stack">
              <View className="flex-row items-baseline justify-between gap-item">
                <T w={6} className="flex-1" numberOfLines={1}>
                  {item.name}
                </T>
                <T num w={6}>
                  {money(item.balance)}
                </T>
              </View>
              <Bar value={start > 0 ? (start - item.balance) / start : 1} label={`${item.name} paid off`} />
              <T num className="text-[15px] text-muted-foreground">
                {paid
                  ? "Paid off"
                  : `${percent(item.interest_rate)} APR, ${money(item.minimum_payment)} ${paymentLabel(item.type, "minimum", "monthly")}${p && p.payoffLabel !== "—" ? `, done ${p.payoffLabel}` : ""}`}
              </T>
            </View>
          </Row>
        );
      }}
      ListFooterComponent={
        <View className="pt-item">
          <Row onPress={() => router.push("/debt")}>
            <Icon name="plus.circle.fill" size={24} color={c.primary} />
            <T w={6} className="flex-1 text-primary">
              Add a debt
            </T>
          </Row>
          {s.plan.clearsDebt && s.plan.totalInterest > 0 ? (
            <T num className="px-margin pt-inset text-[15px] text-muted-foreground">
              On this plan you pay about {money(Math.round(s.plan.totalInterest))} in interest.
            </T>
          ) : null}
        </View>
      }
    />
  );
}
