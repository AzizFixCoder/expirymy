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
  extra?: { qty?: number; value?: number },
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
  extra?: { qty?: number; value?: number },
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

// ---- Supabase sync (fire-and-forget; localStorage is the source of truth
// until auth/realtime land). No-ops when Supabase env vars are missing. ----
const HOUSEHOLD_KEY = "expirymy:household-id";

type SupabaseClient = {
  from: (table: string) => {
    insert: (rows: unknown) => PromiseLike<{ error: { message: string } | null }>;
    select: (cols: string) => {
      order: (col: string, opts: { ascending: boolean }) => {
        limit: (n: number) => Promise<{ data: unknown[] | null; error: { message: string } | null }>;
      };
    };
  };
};

let supabase: SupabaseClient | null | undefined;

async function getSupabase(): Promise<SupabaseClient | null> {
  if (supabase !== undefined) return supabase;
  try {
    const mod = await import("./supabase");
    supabase = mod.supabase as unknown as SupabaseClient;
  } catch {
    supabase = null; // env vars missing — stay offline
  }
  return supabase;
}

/** Returns the cached household id, creating the household row if needed. */
export async function ensureHousehold(name: string): Promise<string | null> {
  const client = await getSupabase();
  if (!client) return null;
  try {
    const cached = localStorage.getItem(HOUSEHOLD_KEY);
    if (cached) return cached;
    const { error } = await client.from("households").insert({ name });
    if (error) throw new Error(error.message);
    // fetch the id back (no returning support through this minimal surface)
    const { data, error: err2 } = await client
      .from("households")
      .select("id")
      .order("created_at", { ascending: false })
      .limit(1);
    if (err2 || !data?.length) throw new Error(err2?.message ?? "no household returned");
    const id = (data[0] as { id: string }).id;
    localStorage.setItem(HOUSEHOLD_KEY, id);
    return id;
  } catch {
    return null;
  }
}

/** Best-effort insert of one activity entry. Resolves false on any failure. */
export async function pushActivity(entry: Activity, householdId: string): Promise<boolean> {
  const client = await getSupabase();
  if (!client) return false;
  try {
    const { error } = await client.from("activity_logs").insert({
      client_id: entry.id,
      household_id: householdId,
      actor: entry.actor,
      action: entry.action,
      food: entry.food,
      type: entry.type,
      qty: entry.qty,
      value: entry.value,
      at: entry.at,
    });
    if (error) throw new Error(error.message);
    return true;
  } catch {
    return false;
  }
}

/** Loads remote activity for the household, newest first. Null when offline. */
export async function fetchActivity(householdId: string): Promise<Activity[] | null> {
  const client = await getSupabase();
  if (!client) return null;
  try {
    const { data, error } = await client
      .from("activity_logs")
      .select("*")
      .order("at", { ascending: false })
      .limit(MAX_ENTRIES);
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => {
      const r = row as Record<string, unknown>;
      return {
        id: (r.client_id as string) ?? String(r.id),
        actor: (r.actor as string) ?? "Someone",
        action: (r.action as string) ?? "",
        food: (r.food as string) ?? "",
        at: (r.at as string) ?? new Date().toISOString(),
        type: (r.type as string) as Activity["type"],
        initials: initialsFor((r.actor as string) ?? "?"),
        qty: (r.qty as number | null) ?? undefined,
        value: (r.value as number | null) ?? undefined,
      };
    });
  } catch {
    return null;
  }
}
