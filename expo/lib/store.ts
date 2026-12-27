import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { type Data, emptyData } from "./plan";
import { sampleData } from "./sample";

const KEY = "zerohero.data.v1";

// The first frame draws the example household; what this phone saved replaces it as soon as storage answers.
let state: Data = sampleData();
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw && !loaded) state = { ...emptyData, ...(JSON.parse(raw) as Partial<Data>) };
  })
  .catch(() => {})
  .finally(() => {
    loaded = true;
    emit();
  });

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The budget, debts and transactions kept on this phone. */
export function useData(): Data {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

export function getData(): Data {
  return state;
}

/** Changes the data and saves it. A change made before storage has answered is kept: the late answer never overwrites it. */
export function update(change: (data: Data) => Data): void {
  state = change(state);
  loaded = true;
  emit();
  AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
}
