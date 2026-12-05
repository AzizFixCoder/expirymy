// AI Chef, on-device recommender.
// Ranks the recipe dataset against what is in the kitchen, favouring food that
// is about to expire so it gets eaten instead of thrown away.

import { getFoodEntry, matchFood } from "./foodDictionary";
import { RECIPES, type Recipe } from "./recipes";

/** The slice of an inventory item the chef needs. Matches App's Food type. */
export type KitchenItem = {
  id: number;
  name: string;
  qty: number;
  unit: string;
  /** Days until expiry; negative = expired; null = unknown. */
  days: number | null;
};

export type ChefIngredient = {
  /** Inventory item used, or null when the kitchen doesn't have it. */
  foodId: number | null;
  name: string;
  qty: number;
  unit: string;
  /** Expires within 3 days: cook this first. */
  soon: boolean;
  /** Kitchen has at least the amount the recipe asks for. */
  enough: boolean;
  optional: boolean;
};

export type ChefRecipe = {
  id: string;
  title: string;
  subtitle: string;
  minutes: number;
  servings: number;
  /** Why the chef picked it, e.g. "Uses Roti (1 day left) and Telur (2 days left)". */
  reason: string;
  source: "local" | "cloud";
  ingredients: ChefIngredient[];
  /** Required ingredients the kitchen doesn't have. */
  missing: string[];
  staples: string[];
  steps: string[];
  score: number;
};

/** How urgently an item should be used, by days left. */
export function urgency(days: number | null): number {
  if (days === null) return 0.5;
  if (days <= 1) return 4;
  if (days <= 3) return 3;
  if (days <= 7) return 1.5;
  return 0.7;
}

export function daysLabel(days: number | null): string {
  if (days === null) return "no date";
  if (days === 0) return "today";
  return days === 1 ? "1 day left" : `${days} days left`;
}

/** Group usable (not expired, in stock) items by dictionary key, soonest first. */
export function indexKitchen(items: KitchenItem[]): Map<string, KitchenItem[]> {
  const byKey = new Map<string, KitchenItem[]>();
  for (const item of items) {
    if (item.qty <= 0) continue;
    if (item.days !== null && item.days < 0) continue; // never cook expired food
    const m = matchFood(item.name);
    if (!m) continue;
    const list = byKey.get(m.entry.key) ?? [];
    list.push(item);
    byKey.set(m.entry.key, list);
  }
  for (const list of byKey.values()) list.sort((a, b) => (a.days ?? 999) - (b.days ?? 999));
  return byKey;
}

function amountFor(amount: Record<string, number>, unit: string): number | null {
  return amount[unit] ?? amount[unit.toLowerCase()] ?? null;
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

/** What the household has told the chef by cooking. */
export type ChefPrefs = {
  /** Recipe id -> times cooked. */
  cooked?: Record<string, number>;
};

function scoreRecipe(
  recipe: Recipe,
  kitchen: Map<string, KitchenItem[]>,
  prefs: ChefPrefs,
): ChefRecipe | null {
  const ingredients: ChefIngredient[] = [];
  const missing: string[] = [];
  const urgent: KitchenItem[] = [];
  let score = 0;
  let required = 0;
  let haveRequired = 0;
  let haveAny = 0;

  for (const ing of recipe.ingredients) {
    const entry = getFoodEntry(ing.key);
    const label = entry?.name ?? ing.key;
    const item = kitchen.get(ing.key)?.[0];
    if (!ing.optional) required++;

    if (!item) {
      if (!ing.optional) {
        missing.push(label);
        const unit = entry?.unit ?? Object.keys(ing.amount)[0];
        ingredients.push({
          foodId: null, name: label, qty: amountFor(ing.amount, unit) ?? 1, unit,
          soon: false, enough: false, optional: false,
        });
      }
      continue;
    }

    haveAny++;
    if (!ing.optional) haveRequired++;
    const want = amountFor(ing.amount, item.unit) ?? Math.min(item.qty, 1);
    const u = urgency(item.days);
    score += (ing.optional ? 0.6 : 1) * (1 + u);
    if (item.days !== null && item.days <= 3) urgent.push(item);
    ingredients.push({
      foodId: item.id,
      name: item.name,
      qty: round(Math.min(want, item.qty)),
      unit: item.unit,
      soon: item.days !== null && item.days <= 3,
      enough: item.qty >= want,
      optional: !!ing.optional,
    });
  }

  // Must be cookable: most required ingredients present, or for "use anything"
  // recipes with no required ingredients, at least two things from the kitchen.
  if (required > 0 && haveRequired / required < 0.5) return null;
  if (required === 0 && haveAny < 2) return null;
  if (haveAny === 0) return null;

  score -= 3 * missing.length;
  score += recipe.minutes <= 15 ? 0.3 : 0; // small nudge for quick meals
  // Favourites rise a little, capped so using up food still matters most.
  score += 0.4 * Math.min(3, prefs.cooked?.[recipe.id] ?? 0);

  const reason = urgent.length
    ? `Uses ${urgent
        .slice(0, 3)
        .map((i) => `${i.name} (${daysLabel(i.days)})`)
        .join(", ")} before it goes to waste`
    : "Made with what you already have";

  return {
    id: recipe.id,
    title: recipe.title,
    subtitle: recipe.subtitle,
    minutes: recipe.minutes,
    servings: recipe.servings,
    reason,
    source: "local",
    ingredients,
    missing,
    staples: recipe.staples.map((k) => getFoodEntry(k)?.name ?? k),
    steps: recipe.steps,
    score: round(score),
  };
}

/** Recipes the kitchen can make now, best first. */
export function recommendRecipes(
  items: KitchenItem[],
  limit = 6,
  prefs: ChefPrefs = {},
): ChefRecipe[] {
  const kitchen = indexKitchen(items);
  return RECIPES.map((r) => scoreRecipe(r, kitchen, prefs))
    .filter((r): r is ChefRecipe => r !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
