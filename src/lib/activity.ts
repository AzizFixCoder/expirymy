export type ActivityType = "ADD" | "CONSUME" | "DISCARD" | "EDIT" | "COOK";

export type Activity = {
  id: string;
  actor: string;
  action: string;
  food: string;
  /** ISO timestamp of when the activity happened */
  at: string;
  type: ActivityType;
  initials: string;
  /** Number of distinct items this entry accounts for (defaults to 1) */
  qty?: number;
  /** Estimated RM value consumed or discarded by this entry */
  value?: number;
  /** The kitchen this happened in (each kitchen keeps its own history) */
  kitchen?: string;
};

const STORAGE_KEY = "expirymy:activity";
const MAX_ENTRIES = 100;

export function initialsFor(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const words = trimmed.split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

export function relativeTime(at: string): string {
  const diffMs = Date.now() - new Date(at).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins === 1) return "1 min ago";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours === 1) return "1 hour ago";
  if (hours < 24) return `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(at).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

export function makeActivity(
  actor: string,
  action: string,
  food: string,
  type: ActivityType,
  extra?: { qty?: number; value?: number; kitchen?: string },
): Activity {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    actor,
    action,
    food,
    at: new Date().toISOString(),
    type,
    initials: initialsFor(actor),
    ...extra,
  };
}

export function addActivity(
  entries: Activity[],
  actor: string,
  action: string,
  food: string,
  type: ActivityType,
  extra?: { qty?: number; value?: number; kitchen?: string },
): Activity[] {
  return [makeActivity(actor, action, food, type, extra), ...entries].slice(0, MAX_ENTRIES);
}

export function loadActivity(): Activity[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (a): a is Activity =>
        typeof a?.id === "string" && typeof a?.at === "string" && typeof a?.type === "string",
    );
  } catch {
    return [];
  }
}

export function saveActivity(entries: Activity[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
  } catch {
    // storage unavailable (e.g. quota) — activity stays in memory only
  }
}

export type ReportTotals = {
  consumed: number;
  wasted: number;
  value: number;
  wasteValue: number;
};

export function reportTotals(entries: Activity[]): ReportTotals {
  const totals: ReportTotals = { consumed: 0, wasted: 0, value: 0, wasteValue: 0 };
  for (const a of entries) {
    if (a.type === "CONSUME") {
      totals.consumed += a.qty ?? 1;
      totals.value += a.value ?? 0;
    } else if (a.type === "DISCARD") {
      totals.wasted += a.qty ?? 1;
      totals.wasteValue += a.value ?? 0;
    }
  }
  totals.value = Math.round(totals.value * 100) / 100;
  totals.wasteValue = Math.round(totals.wasteValue * 100) / 100;
  return totals;
}

/**
 * Accepts history saved by any earlier version (numeric ids or times, no actor
 * or kitchen) and returns it in the current shape, newest first.
 */
export function normalizeActivity(entries: unknown[], defaultKitchen: string): Activity[] {
  const out: Activity[] = [];
  for (const raw of entries) {
    const a = raw as Record<string, unknown>;
    if (!a || typeof a.type !== "string") continue;
    const at =
      typeof a.at === "number"
        ? new Date(a.at).toISOString()
        : typeof a.at === "string"
          ? a.at
          : new Date().toISOString();
    const actor = typeof a.actor === "string" ? a.actor : "You";
    out.push({
      id: String(a.id ?? `${Date.parse(at)}-${out.length}`),
      actor,
      action: String(a.action ?? ""),
      food: String(a.food ?? ""),
      at,
      type: a.type as ActivityType,
      initials: typeof a.initials === "string" ? a.initials : initialsFor(actor),
      qty: typeof a.qty === "number" ? a.qty : typeof a.items === "number" ? a.items : undefined,
      value: typeof a.value === "number" ? a.value : undefined,
      kitchen: typeof a.kitchen === "string" ? a.kitchen : defaultKitchen,
    });
  }
  return out.sort((x, y) => y.at.localeCompare(x.at));
}

// Cloud copies of the history travel with the signed-in user's kitchen
// (src/lib/sync.ts), protected by Row Level Security per user.
