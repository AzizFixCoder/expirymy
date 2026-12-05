import { describe, expect, it } from "vitest";
import { recommendRecipes, type KitchenItem } from "../../src/ai/chef";
import {
  emptyLearning,
  learnCooked,
  learnFromSaved,
  loadLearning,
  memoryFrom,
  personalShelfDays,
  saveLearning,
  type KeyValueStore,
} from "../../src/ai/learning";
import { parseReceipt } from "../../src/ai/receiptParser";

const TODAY = new Date(2026, 11, 5);

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

describe("learning receipt names", () => {
  it("maps a misread line to the food the user chose, next scan", () => {
    const data = learnFromSaved(emptyLearning(), [
      { raw: "KCG BTL 2.00", suggested: "Kcg Btl", name: "Kacang panjang", unit: "g", days: 4 },
    ]);
    const { rows } = parseReceipt("KCG BTL 2.00", TODAY, memoryFrom(data));
    expect(rows[0]).toMatchObject({
      name: "Kacang panjang",
      unit: "g",
      unknown: false,
      date: "2026-12-09", // dictionary shelf life: one sample is not enough to override
    });
    expect(rows[0].ai?.learned).toBe(true);
  });

  it("remembers a non-food name without inventing an expiry date", () => {
    const data = learnFromSaved(emptyLearning(), [
      {
        raw: "XYZ PENCUCI LANTAI 2L 8.90",
        suggested: "Xyz Pencuci Lantai",
        name: "Sabun lantai",
        unit: "bottle",
        days: null,
      },
    ]);
    const { rows } = parseReceipt("XYZ PENCUCI LANTAI 2L 8.90", TODAY, memoryFrom(data));
    expect(rows[0]).toMatchObject({ name: "Sabun lantai", unknown: true, date: "" });
  });

  it("learns nothing when the user kept the AI's name", () => {
    const data = learnFromSaved(emptyLearning(), [
      { raw: "TOMATO 2.50", suggested: "Tomato", name: "Tomato", unit: "pcs", days: 6 },
    ]);
    expect(data.aliases).toEqual({});
  });
});

describe("learning shelf life", () => {
  const susu = { name: "Susu segar", unit: "ml", days: 10 };

  it("needs two samples before replacing the default", () => {
    const once = learnFromSaved(emptyLearning(), [susu]);
    expect(personalShelfDays(once, "susu")).toBeUndefined();
    const twice = learnFromSaved(once, [susu]);
    expect(personalShelfDays(twice, "susu")).toBe(10);
  });

  it("uses the household's shelf life on the next scan", () => {
    const data = learnFromSaved(emptyLearning(), [susu, susu]);
    const { rows } = parseReceipt("SUSU DL 1L 7.90", TODAY, memoryFrom(data));
    expect(rows[0].date).toBe("2026-12-15");
  });

  it("uses the median and ignores impossible dates", () => {
    const data = learnFromSaved(emptyLearning(), [
      { ...susu, days: 3 },
      { ...susu, days: 9 },
      { ...susu, days: 4 },
      { ...susu, days: 0 },
      { ...susu, days: 900 },
    ]);
    expect(data.shelf.susu).toEqual([3, 9, 4]);
    expect(personalShelfDays(data, "susu")).toBe(4);
  });
});

describe("learning storage", () => {
  it("saves and loads", () => {
    const store = memoryStore();
    const data = learnCooked(emptyLearning(), "telur-dadar");
    saveLearning(data, store);
    expect(loadLearning(store)).toEqual(data);
  });

  it("starts fresh when storage is corrupted", () => {
    const store = memoryStore();
    store.setItem("expirymy.learning.v1", "{not json");
    expect(loadLearning(store)).toEqual(emptyLearning());
  });
});

describe("learning favourite recipes", () => {
  const kitchen: KitchenItem[] = [
    { id: 1, name: "Roti wholemeal", qty: 4, unit: "slices", days: 1 },
    { id: 2, name: "Telur kampung", qty: 10, unit: "pcs", days: 2 },
    { id: 3, name: "Susu segar", qty: 500, unit: "ml", days: 3 },
  ];

  it("ranks a recipe the household cooks a little higher", () => {
    const base = recommendRecipes(kitchen);
    const target = base[base.length - 1];
    let data = emptyLearning();
    for (let i = 0; i < 3; i++) data = learnCooked(data, target.id);
    const withPrefs = recommendRecipes(kitchen, 6, { cooked: data.cooked });
    expect(withPrefs.find((r) => r.id === target.id)!.score).toBeCloseTo(target.score + 1.2, 1);
  });
});
