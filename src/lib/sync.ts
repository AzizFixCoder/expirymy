// Cloud sync for signed-in users: one JSON document per user in Supabase
// (table kitchen_data, see supabase/schema.sql). Row Level Security means a
// user can only ever read or write their own row.
//
// Strategy (simple and predictable):
//   - first sign-in on a device: merge what is on the device with the account,
//   - after that: whichever copy changed last wins,
//   - every change is pushed a moment later; the account is re-read when the
//     app comes back to the foreground.

import type { LearningData } from "../ai/learning";
import { supabase } from "./supabase";

export type SyncDoc<F, A> = {
  foods: F[];
  activity: A[];
  kitchens: string[];
  kitchen: string;
  learning: LearningData;
  /** ms since epoch of the last change. */
  updatedAt: number;
};

type WithId = { id: number | string };
/** A time as ms since epoch, from a number or an ISO string. */
const toMs = (at: number | string) => (typeof at === "number" ? at : Date.parse(at));

/** Union by id; on a clash the item from `b` wins. Keeps `a`'s order, then `b`'s new items. */
function unionById<T extends WithId>(a: T[], b: T[]): T[] {
  const fromB = new Map(b.map((x) => [x.id, x]));
  const seen = new Set<number | string>();
  const out: T[] = [];
  for (const x of a) {
    out.push(fromB.get(x.id) ?? x);
    seen.add(x.id);
  }
  for (const x of b) if (!seen.has(x.id)) out.push(x);
  return out;
}

function mergeLearning(a: LearningData, b: LearningData): LearningData {
  const shelf: Record<string, number[]> = { ...a.shelf };
  for (const [k, v] of Object.entries(b.shelf)) shelf[k] = [...(shelf[k] ?? []), ...v].slice(-20);
  const cooked: Record<string, number> = { ...a.cooked };
  for (const [k, v] of Object.entries(b.cooked)) cooked[k] = Math.max(cooked[k] ?? 0, v);
  return { v: 1, aliases: { ...a.aliases, ...b.aliases }, shelf, cooked };
}

/** Combine the device's data with the account's, losing nothing from either. */
export function mergeDocs<F extends WithId, A extends WithId & { at: number | string }>(
  device: SyncDoc<F, A>,
  account: SyncDoc<F, A>,
): SyncDoc<F, A> {
  return {
    foods: unionById(account.foods, device.foods),
    activity: unionById(account.activity, device.activity).sort((x, y) => toMs(y.at) - toMs(x.at)),
    kitchens: [...new Set([...account.kitchens, ...device.kitchens])],
    kitchen: account.kitchen || device.kitchen,
    learning: mergeLearning(account.learning, device.learning),
    updatedAt: Math.max(device.updatedAt, account.updatedAt),
  };
}

/** What to do with the two copies when a signed-in user opens the app. */
export function decideSync(
  device: { updatedAt: number },
  account: { updatedAt: number } | null,
  firstTimeOnDevice: boolean,
): "push" | "pull" | "merge" | "none" {
  if (!account) return "push";
  if (firstTimeOnDevice) return "merge";
  if (account.updatedAt > device.updatedAt) return "pull";
  if (device.updatedAt > account.updatedAt) return "push";
  return "none";
}

export async function pullDoc<F, A>(userId: string): Promise<SyncDoc<F, A> | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("kitchen_data")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return (data?.data as SyncDoc<F, A> | undefined) ?? null;
}

export async function pushDoc<F, A>(userId: string, doc: SyncDoc<F, A>): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from("kitchen_data")
    .upsert({ user_id: userId, data: doc, updated_at: new Date(doc.updatedAt).toISOString() });
  if (error) throw error;
}
