import type { TabAction } from "@/components/tab-action-shared";

/** The app's places, once: the phone tab bar and Quick view's bar both map over this list. */
export const tabs = [
  { name: "index", title: "Plan", sf: { default: "flag", selected: "flag.fill" }, md: "flag", web: "flag" },
  { name: "budget", title: "Budget", sf: { default: "list.bullet", selected: "list.bullet" }, md: "format_list_bulleted", web: "format_list_bulleted" },
  { name: "debts", title: "Debts", sf: { default: "creditcard", selected: "creditcard.fill" }, md: "credit_card", web: "credit_card" },
  { name: "transactions", title: "Transactions", sf: { default: "arrow.up.arrow.down", selected: "arrow.up.arrow.down" }, md: "swap_vert", web: "swap_vert" },
] as const;

export const accent = "#0f756d";
export const accentTint = "#cfe6e3";

export const tabAction: TabAction = { title: "Add transaction", sf: "plus", md: "add", web: "add", href: "/transaction" };
