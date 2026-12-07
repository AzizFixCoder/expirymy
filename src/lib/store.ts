import type { Activity } from "./activity";
import { loadActivity, normalizeActivity } from "./activity";
import type { Food } from "./foods";
import { loadLearning, type LearningData } from "../ai/learning";

const STORE = "expirymy.data.v1";
const LEGACY_SYNC_USER = "expirymy.sync.user";
const LEGACY_OWNER = "expirymy.data.legacy-owner";
export const DEFAULT_KITCHEN = "My kitchen";
export const accountStoreKey = (userId: string) => `${STORE}.${userId}`;
export const accountSyncKey = (userId: string) => `expirymy.sync.user.${userId}`;

export type Saved = {
  foods: Food[];
  activity: Activity[];
  kitchens: string[];
  kitchen: string;
  /** ms since epoch of the last change, to compare with the cloud copy. */
  updatedAt: number;
  learning?: LearningData;
};

const DAY = 86400000;
const todayStart = () => new Date().setHours(0, 0, 0, 0);
export const daysUntil = (expires: number | null) =>
  expires === null ? null : Math.round((expires - todayStart()) / DAY);

/** Recompute "days left" from each item's saved expiry date. */
export const withDays = (foods: Food[]) =>
  foods.map((f) => ({ ...f, days: daysUntil(f.expires ?? null) }));

export function claimLegacyData(userId: string) {
  try {
    const owner = localStorage.getItem(LEGACY_SYNC_USER) ?? localStorage.getItem(LEGACY_OWNER);
    if (!owner) localStorage.setItem(LEGACY_OWNER, userId);
  } catch {
    // This browser may block local storage.
  }
}

export function loadAccountData(userId: string): Saved {
  const fallback: Saved = {
    foods: [],
    activity: [],
    kitchens: [DEFAULT_KITCHEN],
    kitchen: DEFAULT_KITCHEN,
    updatedAt: 0,
  };
  try {
    const accountData = localStorage.getItem(accountStoreKey(userId));
    const owner = localStorage.getItem(LEGACY_SYNC_USER) ?? localStorage.getItem(LEGACY_OWNER);
    const useLegacy = accountData === null && owner === userId;
    if (useLegacy) {
      fallback.activity = normalizeActivity(loadActivity(), DEFAULT_KITCHEN);
      fallback.learning = loadLearning();
    }
    const d = JSON.parse((useLegacy ? localStorage.getItem(STORE) : accountData) ?? "null");
    if (!d || !Array.isArray(d.foods) || !Array.isArray(d.kitchens) || !d.kitchens.length)
      return fallback;
    return {
      foods: withDays(d.foods),
      activity: normalizeActivity(Array.isArray(d.activity) ? d.activity : [], d.kitchens[0]),
      kitchens: d.kitchens,
      kitchen: d.kitchens.includes(d.kitchen) ? d.kitchen : d.kitchens[0],
      updatedAt: typeof d.updatedAt === "number" ? d.updatedAt : 0,
      learning: useLegacy ? fallback.learning : d.learning,
    };
  } catch {
    return fallback;
  }
}

export function hasAccountSynced(userId: string) {
  try {
    return localStorage.getItem(accountSyncKey(userId)) === "1" || localStorage.getItem(LEGACY_SYNC_USER) === userId;
  } catch {
    return false;
  }
}
