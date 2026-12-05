import type { IconName } from "../components/ui";

export type Food = {
  id: number;
  name: string;
  category: string;
  storage: string;
  qty: number;
  unit: string;
  price: number;
  /** Derived from `expires` on load; kept for sorting and display. */
  days: number | null;
  /** Local-midnight timestamp of the expiry date, or null for "No date". */
  expires: number | null;
  kind: IconName;
  color: string;
  kitchen: string;
};
export type Tone = "fresh" | "soon" | "expired" | "none";

export const navItems: { path: string; label: string; icon: IconName }[] = [
  { path: "/dashboard", label: "Home", icon: "home" },
  { path: "/inventory", label: "Stock", icon: "stock" },
  { path: "/recipes", label: "AI Chef", icon: "chef" },
  { path: "/settings", label: "Profile", icon: "users" },
];
export const STOCK_FILTERS = ["All", "Expiring", "Expired", "No date"];

export function expiry(days: number | null): { text: string; tone: Tone } {
  if (days === null) return { text: "No date", tone: "none" };
  if (days < 0) return { text: "Expired", tone: "expired" };
  if (days === 0) return { text: "Today", tone: "soon" };
  return { text: `${days}d left`, tone: days <= 3 ? "soon" : "fresh" };
}
/** Expired first, then soonest; items without a date last. */
export const byUrgency = (a: Food, b: Food) => (a.days ?? 99999) - (b.days ?? 99999);
export const rm = (n: number) => `RM ${n.toFixed(2)}`;
