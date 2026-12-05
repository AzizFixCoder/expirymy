// Household learning, on-device.
// When the user saves groceries, ExpiryMY remembers what they corrected:
//   - receipt lines it misread ("KCG BTL" -> "Kacang panjang"), so the next
//     scan of the same line is right,
//   - how long a food really lasts in this home (median of their own dates),
//   - which recipes they actually cook, to rank those a little higher.
// Everything stays in this browser's localStorage; nothing is sent anywhere.

import { matchFood, normalize } from "./foodDictionary";
import { cleanName, type LearningMemory } from "./receiptParser";

export type LearnedAlias = {
  name: string;
  key?: string;
  unit?: string;
  /** Times the user saved this line under this name. */
  count: number;
  /** Last used, ms since epoch: the oldest are dropped first. */
  at: number;
};

export type LearningData = {
  v: 1;
  /** Normalized, cleaned receipt line -> what the user saved it as. */
  aliases: Record<string, LearnedAlias>;
  /** Food key -> recent shelf lives (days) the user chose, newest last. */
  shelf: Record<string, number[]>;
  /** Recipe id -> times cooked. */
  cooked: Record<string, number>;
};

/** One saved grocery row, as the learner sees it. */
export type SavedItem = {
  /** Receipt line it came from; absent for manual entries. */
  raw?: string;
  /** Name the AI suggested; absent for manual entries. */
  suggested?: string;
  name: string;
  unit: string;
  /** Days from today to the expiry date the user saved; null = unknown. */
  days: number | null;
};

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const STORAGE_KEY = "expirymy.learning.v1";
const MAX_ALIASES = 500;
const SHELF_SAMPLES = 7;
/** Samples needed before a household's own shelf life replaces the default. */
const MIN_SHELF_SAMPLES = 2;

export function emptyLearning(): LearningData {
  return { v: 1, aliases: {}, shelf: {}, cooked: {} };
}

function browserStore(): KeyValueStore | undefined {
  try {
    return typeof localStorage === "undefined" ? undefined : localStorage;
  } catch {
    return undefined; // storage blocked, e.g. some private modes
  }
}

export function loadLearning(store = browserStore()): LearningData {
  try {
    const parsed = JSON.parse(store?.getItem(STORAGE_KEY) ?? "null");
    if (parsed?.v === 1 && parsed.aliases && parsed.shelf && parsed.cooked) return parsed;
  } catch {
    // corrupted: start fresh
  }
  return emptyLearning();
}

export function saveLearning(data: LearningData, store = browserStore()): void {
  try {
    store?.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // quota full or blocked: learning is a nice-to-have
  }
}

export function clearLearning(store = browserStore()): LearningData {
  try {
    store?.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return emptyLearning();
}

/** The key a receipt line is remembered under; the parser looks it up the same way. */
export function lineKey(raw: string): string {
  return normalize(cleanName(raw));
}

/** Returns new learning data that includes what this save taught us. */
export function learnFromSaved(
  data: LearningData,
  items: SavedItem[],
  now = Date.now(),
): LearningData {
  const aliases = { ...data.aliases };
  const shelf = { ...data.shelf };

  for (const item of items) {
    const name = item.name.trim();
    if (!name) continue;
    const entry = matchFood(name)?.entry;

    // Remember a receipt line only when the user changed the AI's name for it.
    if (item.raw && item.suggested !== undefined && name !== item.suggested.trim()) {
      const k = lineKey(item.raw);
      if (k.length >= 3) {
        const prev = aliases[k];
        aliases[k] = {
          name,
          key: entry?.key,
          unit: item.unit || undefined,
          count: prev?.name === name ? prev.count + 1 : 1,
          at: now,
        };
      }
    }

    // A sensible expiry date for a known food teaches its shelf life here.
    if (entry && item.days !== null && item.days >= 1 && item.days <= 730) {
      shelf[entry.key] = [...(shelf[entry.key] ?? []), item.days].slice(-SHELF_SAMPLES);
    }
  }

  return { ...data, aliases: prune(aliases), shelf };
}

export function learnCooked(data: LearningData, recipeId: string): LearningData {
  return { ...data, cooked: { ...data.cooked, [recipeId]: (data.cooked[recipeId] ?? 0) + 1 } };
}

function prune(aliases: Record<string, LearnedAlias>): Record<string, LearnedAlias> {
  const entries = Object.entries(aliases);
  if (entries.length <= MAX_ALIASES) return aliases;
  entries.sort((a, b) => b[1].at - a[1].at);
  return Object.fromEntries(entries.slice(0, MAX_ALIASES));
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

/** This household's shelf life for a food, once there are enough samples. */
export function personalShelfDays(data: LearningData, key: string): number | undefined {
  const samples = data.shelf[key];
  return samples && samples.length >= MIN_SHELF_SAMPLES ? median(samples) : undefined;
}

/** Adapter for the receipt parser. */
export function memoryFrom(data: LearningData): LearningMemory {
  return {
    alias: (cleanedLine) => data.aliases[cleanedLine],
    shelfDays: (key) => personalShelfDays(data, key),
  };
}

export function learningSummary(data: LearningData) {
  return {
    names: Object.keys(data.aliases).length,
    foods: Object.values(data.shelf).filter((s) => s.length >= MIN_SHELF_SAMPLES).length,
    meals: Object.values(data.cooked).reduce((a, b) => a + b, 0),
  };
}
