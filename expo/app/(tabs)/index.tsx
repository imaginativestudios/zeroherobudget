import { router } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";

import { Bar, Hairline, Icon, Row, SectionTitle, T, useTabPadding } from "@/components/zh/ui";
import { dayKey, dayLabel, money } from "@/lib/format";
import { readable } from "@/lib/layout";
import { summarize } from "@/lib/plan";
import { strategyReason } from "@/lib/shared/strategyTarget";
import { useData } from "@/lib/store";

export default function PlanScreen() {
  const data = useData();
  const pad = useTabPadding();
  const s = summarize(data);
  const hasDebts = data.debts.some((d) => d.balance > 0);
  const debtFree = data.debts.length > 0 && !hasDebts;
  const recent = data.transactions.slice(0, 3);
  const targetPlan = s.target ? s.plan.priorityOrder.find((p) => p.id === s.target?.id) : undefined;

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, pad]}>
      <View className="flex-row items-start justify-between px-margin">
        <T w={5} className="pt-stack text-[15px] text-muted-foreground">
          {debtFree ? "You owe nothing" : hasDebts ? "Debt-free by" : "Your plan"}
        </T>
        <Pressable accessibilityRole="button" accessibilityLabel="About Zero Hero" onPress={() => router.push("/about")} className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60">
          <Icon name="info.circle" size={24} />
        </Pressable>
      </View>

      <View className="px-margin">
        {debtFree ? (
          <T w={7} accessibilityRole="header" className="text-[52px] leading-[60px] text-primary">
            Debt-free
          </T>
        ) : !hasDebts ? (
          <>
            <T w={7} accessibilityRole="header" className="text-[34px] leading-[41px]">
              Add a debt to see your debt-free date
            </T>
            <Pressable accessibilityRole="button" onPress={() => router.push("/debt")} className="mt-inset min-h-[52px] items-center justify-center rounded-control bg-primary active:opacity-80">
              <T w={6} className="text-primary-foreground">
                Add a debt
              </T>
            </Pressable>
          </>
        ) : s.plan.clearsDebt ? (
          <T w={7} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit className="text-[64px] leading-[74px] text-primary">
            {s.plan.debtFreeDate}
          </T>
        ) : (
          <>
            <T w={7} accessibilityRole="header" className="text-[34px] leading-[41px]">
              No payoff date yet
            </T>
            <T className="pt-stack text-[15px] text-muted-foreground">Your payments do not cover the interest. Add to a payment in your budget to get a date.</T>
          </>
        )}

        {hasDebts ? (
          <View className="gap-stack pt-inset">
            <Bar value={s.paidShare} label="Share of your debt paid off" />
            <View className="flex-row items-baseline justify-between">
              <T num className="text-[15px] text-muted-foreground">
                {Math.round(s.paidShare * 100)}% paid off
              </T>
              <T num w={5} className="text-[15px]">
                {money(s.owed)} to go
              </T>
            </View>
          </View>
        ) : null}
      </View>

      {s.target ? (
        <>
          <SectionTitle>Next priority</SectionTitle>
          <Row onPress={() => router.push({ pathname: "/debt", params: { id: s.target?.id ?? "" } })} accessibilityLabel={`${s.target.name}, ${money(s.target.balance)} left`}>
            <View className="h-[44px] w-[44px] items-center justify-center rounded-control bg-accent">
              <T w={7} className="text-accent-foreground">
                1
              </T>
            </View>
            <View className="flex-1">
              <T w={6}>{s.target.name}</T>
              <T className="text-[15px] text-muted-foreground">
                {targetPlan && targetPlan.payoffLabel !== "—" ? `Paid off ${targetPlan.payoffLabel}` : strategyReason(data.strategy)}
              </T>
            </View>
            <T num w={6}>
              {money(s.target.balance)}
            </T>
            <Icon name="chevron.right" size={16} />
          </Row>
        </>
      ) : null}

      {hasDebts ? (
        <>
          <SectionTitle>Going to debt each month</SectionTitle>
          <Row onPress={() => router.push("/budget")} accessibilityLabel={`${money(s.extra)} beyond your minimum payments. Open budget`}>
            <View className="flex-1">
              <T num w={7} className="text-[28px] leading-[34px]">
                {money(s.extra)}
              </T>
              <T className="text-[15px] text-muted-foreground">
                {s.interestSaved && s.interestSaved >= 1 ? `Beyond minimums. Saves ${money(Math.round(s.interestSaved))} in interest.` : "Beyond your minimum payments"}
              </T>
            </View>
            <Icon name="chevron.right" size={16} />
          </Row>
        </>
      ) : null}

      {recent.length ? (
        <>
          <SectionTitle>Latest transactions</SectionTitle>
          {recent.map((t, i) => (
            <View key={t.id}>
              {i > 0 ? <Hairline /> : null}
              <Row onPress={() => router.push({ pathname: "/transaction", params: { id: t.id } })} accessibilityLabel={`${t.description}, ${money(t.amount)}`}>
                <View className="flex-1">
                  <T numberOfLines={1}>{t.description}</T>
                  <T className="text-[15px] text-muted-foreground">{dayLabel(dayKey(new Date(t.date)))}</T>
                </View>
                <T num w={5} className={t.kind === "income" ? "text-primary" : undefined}>
                  {t.kind === "income" ? "+" : ""}
                  {money(t.amount)}
                </T>
              </Row>
            </View>
          ))}
        </>
      ) : null}

      {data.sample ? (
        <T className="px-margin pt-group text-[15px] text-muted-foreground">
          Example household. Clear it from the info button to start your own.
        </T>
      ) : null}
    </ScrollView>
  );
}
