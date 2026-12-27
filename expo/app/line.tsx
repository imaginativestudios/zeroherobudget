import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { useToast } from "@/components/ui/Toast";
import { Field, FieldGroup, FormScreen } from "@/components/zh/form";
import { Chips, PrimaryButton } from "@/components/zh/ui";
import { groupOf, groups } from "@/lib/categories";
import { parseMoney } from "@/lib/format";
import { success } from "@/lib/haptics";
import { type Line, newId } from "@/lib/plan";
import { getData, update } from "@/lib/store";

export default function LineScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const toast = useToast();
  const [existing] = useState(() => getData().lines.find((l) => l.id === id));
  const [group, setGroup] = useState(existing ? groupOf(existing.category, existing.is_income) : "Housing");
  const [category, setCategory] = useState<string | null>(existing?.category ?? null);
  const [name, setName] = useState(existing?.name ?? "");
  const [amount, setAmount] = useState(existing ? String(existing.amount) : "");
  const [error, setError] = useState<string | null>(null);
  const options = groups.find((g) => g.name === group)?.categories ?? [];
  const shown = category && !options.includes(category) && existing && groupOf(existing.category, existing.is_income) === group ? [...options, category] : options;

  const save = () => {
    const value = parseMoney(amount);
    if (value === null) {
      setError("Enter the monthly amount, such as 520.");
      return;
    }
    const chosen = category && shown.includes(category) ? category : (shown[0] ?? "Miscellaneous");
    const line: Line = { id: existing?.id ?? newId(), name: name.trim() || chosen, category: chosen, amount: value, is_income: group === "Income" };
    update((d) => ({ ...d, lines: existing ? d.lines.map((l) => (l.id === line.id ? line : l)) : [...d.lines, line] }));
    success();
    router.back();
  };

  const remove = () => {
    if (!existing) return;
    const before = getData();
    update((d) => ({ ...d, lines: d.lines.filter((l) => l.id !== existing.id) }));
    router.back();
    toast.show({ message: `Deleted ${existing.name}`, action: { label: "Undo", onPress: () => update(() => before) } });
  };

  return (
    <FormScreen>
      <Field label="Name" value={name} onChangeText={setName} placeholder={category ?? "Groceries"} autoCapitalize="sentences" autoFocus={!existing} />
      <Field
        label="Monthly amount"
        prefix="$"
        value={amount}
        onChangeText={(text) => {
          setAmount(text);
          setError(null);
        }}
        placeholder="0"
        keyboardType="decimal-pad"
        error={error}
      />
      <FieldGroup label="Group">
        <Chips
          options={groups.map((g) => g.name)}
          value={group}
          onChange={(next) => {
            setGroup(next);
            setCategory(null);
          }}
          label="Group"
        />
      </FieldGroup>
      <FieldGroup label="Category">
        <Chips options={shown} value={category} onChange={setCategory} label="Category" />
      </FieldGroup>
      <PrimaryButton onPress={save}>{existing ? "Save" : "Add to budget"}</PrimaryButton>
      {existing ? (
        <PrimaryButton quiet destructive onPress={remove}>
          Delete budget item
        </PrimaryButton>
      ) : null}
    </FormScreen>
  );
}
