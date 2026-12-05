import { describe, expect, it } from "vitest";
import { recommendRecipes, type KitchenItem } from "../../src/ai/chef";
import { getFoodEntry, matchFood } from "../../src/ai/foodDictionary";
import { RECIPES } from "../../src/ai/recipes";

describe("recipe data", () => {
  it("only uses ingredients and staples that are in the food dictionary", () => {
    for (const r of RECIPES) {
      for (const key of [...r.ingredients.map((i) => i.key), ...r.staples]) {
        expect(getFoodEntry(key), `${r.id} uses unknown key "${key}"`).toBeDefined();
      }
    }
  });

  it("has unique recipe ids", () => {
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length);
  });
});

describe("matchFood", () => {
  it("reads receipt shorthand", () => {
    expect(matchFood("GDNIA RT PTH")?.entry.key).toBe("roti");
  });

  it("prefers the longer, more specific alias", () => {
    expect(matchFood("AYAM BRAND SARDIN")?.entry.key).toBe("sardin");
  });

  it("returns null for non-food", () => {
    expect(matchFood("XYZ PENCUCI LANTAI")).toBeNull();
  });
});

describe("recommendRecipes", () => {
  const kitchen: KitchenItem[] = [
    { id: 1, name: "Roti wholemeal", qty: 4, unit: "slices", days: 1 },
    { id: 2, name: "Telur kampung", qty: 10, unit: "pcs", days: 2 },
    { id: 3, name: "Susu segar", qty: 500, unit: "ml", days: 3 },
    { id: 4, name: "Baby spinach", qty: 200, unit: "g", days: -1 },
  ];
  const recipes = recommendRecipes(kitchen);

  it("suggests French toast for bread and eggs that expire soon", () => {
    expect(recipes.map((r) => r.id)).toContain("french-toast");
  });

  it("never cooks expired food", () => {
    const usedIds = recipes.flatMap((r) => r.ingredients.map((i) => i.foodId));
    expect(usedIds).not.toContain(4);
  });

  it("ranks best first", () => {
    const scores = recipes.map((r) => r.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it("explains which expiring items a recipe saves", () => {
    const toast = recipes.find((r) => r.id === "french-toast")!;
    expect(toast.reason).toContain("Roti wholemeal");
  });

  it("returns nothing for an empty kitchen", () => {
    expect(recommendRecipes([])).toEqual([]);
  });
});
