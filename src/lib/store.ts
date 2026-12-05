import type { Activity } from "./activity";
import { loadActivity, normalizeActivity } from "./activity";
import type { Food } from "./foods";

// Everything stays on this device unless the user signs in (see lib/sync.ts).
export const STORE = "expirymy.data.v1";
/** The account this device last synced with. */
export const SYNC_USER = "expirymy.sync.user";
export const DEFAULT_KITCHEN = "My kitchen";

export type Saved = {
  foods: Food[];
  activity: Activity[];
  kitchens: string[];
  kitchen: string;
  /** ms since epoch of the last change, to compare with the cloud copy. */
  updatedAt: number;
};

const DAY = 86400000;
const todayStart = () => new Date().setHours(0, 0, 0, 0);
export const daysUntil = (expires: number | null) =>
  expires === null ? null : Math.round((expires - todayStart()) / DAY);

/** Recompute "days left" from each item's saved expiry date. */
export const withDays = (foods: Food[]) =>
  foods.map((f) => ({ ...f, days: daysUntil(f.expires ?? null) }));

export function loadSaved(): Saved {
  const fallback: Saved = {
    foods: [],
    // History kept by the earlier activity module, if any, joins the default kitchen.
    activity: normalizeActivity(loadActivity(), DEFAULT_KITCHEN),
    kitchens: [DEFAULT_KITCHEN],
    kitchen: DEFAULT_KITCHEN,
    updatedAt: 0,
  };
  try {
    const d = JSON.parse(localStorage.getItem(STORE) ?? "null");
    if (!d || !Array.isArray(d.foods) || !Array.isArray(d.kitchens) || !d.kitchens.length)
      return fallback;
    return {
      foods: withDays(d.foods),
      activity: normalizeActivity(Array.isArray(d.activity) ? d.activity : [], d.kitchens[0]),
      kitchens: d.kitchens,
      kitchen: d.kitchens.includes(d.kitchen) ? d.kitchen : d.kitchens[0],
      updatedAt: typeof d.updatedAt === "number" ? d.updatedAt : 0,
    };
  } catch {
    return fallback;
  }
}
