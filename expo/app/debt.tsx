import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { useToast } from "@/components/ui/Toast";
import { Field, FieldGroup, FormScreen } from "@/components/zh/form";
import { Chips, PrimaryButton } from "@/components/zh/ui";
import { parseMoney } from "@/lib/format";
import { success } from "@/lib/haptics";
import { type Debt, newId } from "@/lib/plan";
import { isCardDebt, ONBOARDING_DEBT_TYPES } from "@/lib/shared/debtTypes";
import { getData, update } from "@/lib/store";

export default function DebtScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const toast = useToast();
  const [existing] = useState(() => getData().debts.find((d) => d.id === id));
  const [type, setType] = useState(existing?.type ?? "credit_card");
  const [name, setName] = useState(existing?.name ?? "");
  const [balance, setBalance] = useState(existing ? String(existing.balance) : "");
  const [rate, setRate] = useState(existing ? String(existing.interest_rate) : "");
  const [payment, setPayment] = useState(existing ? String(existing.minimum_payment) : "");
  const [errors, setErrors] = useState<{ balance?: string; rate?: string; payment?: string }>({});
  const kind = ONBOARDING_DEBT_TYPES.find((t) => t.value === type) ?? ONBOARDING_DEBT_TYPES[0];

  const save = () => {
    const b = parseMoney(balance);
    const r = rate.trim() === "" ? 0 : parseMoney(rate.replace("%", ""));
    const p = payment.trim() === "" ? 0 : parseMoney(payment);
    const next: typeof errors = {};
    if (b === null) next.balance = "Enter what you owe, such as 4,280.";
    if (r === null || r > 100) next.rate = "Enter the yearly rate as a number, such as 24.99.";
    if (p === null) next.payment = "Enter the payment as a number, such as 128.";
    setErrors(next);
    if (b === null || r === null || r > 100 || p === null) return;
    const debt: Debt = {
      id: existing?.id ?? newId(),
      name: name.trim() || kind?.label || "Debt",
      balance: b,
      interest_rate: r,
      minimum_payment: p,
      type,
      _orig: Math.max(existing?._orig ?? b, b),
    };
    update((d) => ({ ...d, debts: existing ? d.debts.map((x) => (x.id === debt.id ? debt : x)) : [...d.debts, debt] }));
    success();
    router.back();
  };

  const remove = () => {
    if (!existing) return;
    const before = getData();
    update((d) => ({ ...d, debts: d.debts.filter((x) => x.id !== existing.id) }));
    router.back();
    toast.show({ message: `Deleted ${existing.name}`, action: { label: "Undo", onPress: () => update(() => before) } });
  };

  return (
    <FormScreen>
      <FieldGroup label="Type">
        <Chips
          options={ONBOARDING_DEBT_TYPES.map((t) => t.label)}
          value={kind?.label ?? null}
          onChange={(label) => setType(ONBOARDING_DEBT_TYPES.find((t) => t.label === label)?.value ?? "credit_card")}
          label="Type of debt"
        />
      </FieldGroup>
      <Field label="Name" value={name} onChangeText={setName} placeholder={kind?.placeholder ?? ""} autoCapitalize="words" autoFocus={!existing} />
      <Field label="Balance" prefix="$" value={balance} onChangeText={setBalance} placeholder="0" keyboardType="decimal-pad" error={errors.balance ?? null} />
      <Field label="Interest rate (APR)" suffix="%" value={rate} onChangeText={setRate} placeholder="0" keyboardType="decimal-pad" error={errors.rate ?? null} />
      <Field label={isCardDebt(type) ? "Minimum payment" : "Monthly payment"} prefix="$" value={payment} onChangeText={setPayment} placeholder="0" keyboardType="decimal-pad" error={errors.payment ?? null} />
      <PrimaryButton onPress={save}>{existing ? "Save" : "Add debt"}</PrimaryButton>
      {existing ? (
        <PrimaryButton quiet destructive onPress={remove}>
          Delete debt
        </PrimaryButton>
      ) : null}
    </FormScreen>
  );
}
