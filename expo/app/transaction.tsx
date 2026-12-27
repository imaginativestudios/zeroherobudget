import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { SegmentedControl } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { Field, FieldGroup, FormScreen } from "@/components/zh/form";
import { Chips, PrimaryButton } from "@/components/zh/ui";
import { DEBT_PAYMENTS } from "@/lib/categories";
import { money, parseMoney } from "@/lib/format";
import { success } from "@/lib/haptics";
import { addTransaction, newId, removeTransaction, type Txn } from "@/lib/plan";
import { getData, update, useData } from "@/lib/store";

export default function TransactionScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const data = useData();
  const toast = useToast();
  // Read once: the sheet edits a copy, and saving replaces the stored transaction.
  const [existing] = useState(() => getData().transactions.find((t) => t.id === id));
  const [kind, setKind] = useState<Txn["kind"]>(existing?.kind ?? "expense");
  const [amount, setAmount] = useState(existing ? String(existing.amount) : "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [category, setCategory] = useState<string | null>(existing?.category ?? null);
  const [debtId, setDebtId] = useState<string | null>(existing?.debtId ?? null);
  const [error, setError] = useState<string | null>(null);

  // The person's own budget categories, in budget order.
  const categories = [...new Set(data.lines.filter((l) => l.is_income === (kind === "income")).map((l) => l.category))];
  if (category && !categories.includes(category)) categories.push(category);
  const debts = data.debts.filter((d) => d.balance > 0 || d.id === debtId);
  const linksDebt = kind === "expense" && category === DEBT_PAYMENTS && debts.length > 0;

  const save = () => {
    const value = parseMoney(amount);
    if (value === null || value <= 0) {
      setError("Enter an amount above $0, such as 24.50.");
      return;
    }
    const txn: Txn = {
      id: existing?.id ?? newId(),
      description: description.trim() || category || (kind === "income" ? "Income" : "Expense"),
      amount: value,
      kind,
      category: category ?? (kind === "income" ? "Income" : "Miscellaneous"),
      date: existing?.date ?? new Date().toISOString(),
      ...(linksDebt && debtId ? { debtId } : {}),
    };
    update((d) => addTransaction(existing ? removeTransaction(d, existing.id) : d, txn));
    success();
    router.back();
  };

  const remove = () => {
    if (!existing) return;
    const before = getData();
    update((d) => removeTransaction(d, existing.id));
    router.back();
    toast.show({ message: `Deleted ${existing.description}`, action: { label: "Undo", onPress: () => update(() => before) } });
  };

  return (
    <FormScreen>
      <SegmentedControl<Txn["kind"]>
        options={[
          { label: "Expense", value: "expense" },
          { label: "Income", value: "income" },
        ]}
        value={kind}
        onChange={(next) => {
          setKind(next);
          setCategory(null);
        }}
      />
      <Field
        label="Amount"
        prefix="$"
        value={amount}
        onChangeText={(text) => {
          setAmount(text);
          setError(null);
        }}
        placeholder="0.00"
        keyboardType="decimal-pad"
        autoFocus={!existing}
        error={error}
      />
      <Field label="Description" value={description} onChangeText={setDescription} placeholder={kind === "income" ? "Paycheck" : "Kroger"} autoCapitalize="words" returnKeyType="done" />
      {categories.length ? (
        <FieldGroup label="Category">
          <Chips options={categories} value={category} onChange={setCategory} label="Category" />
        </FieldGroup>
      ) : null}
      {linksDebt ? (
        <FieldGroup label="Which debt?">
          <Chips
            options={debts.map((d) => d.name)}
            value={debts.find((d) => d.id === debtId)?.name ?? null}
            onChange={(name) => setDebtId(debts.find((d) => d.name === name)?.id ?? null)}
            label="Which debt?"
          />
        </FieldGroup>
      ) : null}
      <PrimaryButton onPress={save}>{existing ? "Save" : parseMoney(amount) ? `Add ${money(parseMoney(amount) ?? 0)}` : "Add transaction"}</PrimaryButton>
      {existing ? (
        <PrimaryButton quiet destructive onPress={remove}>
          Delete transaction
        </PrimaryButton>
      ) : null}
    </FormScreen>
  );
}
