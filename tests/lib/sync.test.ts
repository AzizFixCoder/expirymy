import { describe, expect, it } from "vitest";
import { emptyLearning } from "../../src/ai/learning";
import { decideSync, mergeDocs, type SyncDoc } from "../../src/lib/sync";

type F = { id: number; name: string };
type A = { id: number; at: number };
const doc = (patch: Partial<SyncDoc<F, A>>): SyncDoc<F, A> => ({
  foods: [],
  activity: [],
  kitchens: ["My kitchen"],
  kitchen: "My kitchen",
  learning: emptyLearning(),
  updatedAt: 0,
  ...patch,
});

describe("mergeDocs", () => {
  it("keeps food from both copies, the device's version winning a clash", () => {
    const device = doc({
      foods: [
        { id: 1, name: "Susu (edited)" },
        { id: 3, name: "Roti" },
      ],
    });
    const account = doc({
      foods: [
        { id: 1, name: "Susu" },
        { id: 2, name: "Telur" },
      ],
    });
    expect(mergeDocs(device, account).foods).toEqual([
      { id: 1, name: "Susu (edited)" },
      { id: 2, name: "Telur" },
      { id: 3, name: "Roti" },
    ]);
  });

  it("merges activity newest first and kitchens without duplicates", () => {
    const device = doc({ activity: [{ id: 5, at: 50 }], kitchens: ["My kitchen", "Rumah"] });
    const account = doc({
      activity: [
        { id: 9, at: 90 },
        { id: 1, at: 10 },
      ],
      kitchens: ["My kitchen"],
    });
    const m = mergeDocs(device, account);
    expect(m.activity.map((a) => a.id)).toEqual([9, 5, 1]);
    expect(m.kitchens).toEqual(["My kitchen", "Rumah"]);
  });

  it("combines learning: aliases, shelf samples and highest cooked count", () => {
    const device = doc({
      learning: { v: 1, aliases: {}, shelf: { susu: [5] }, cooked: { "nasi-goreng": 1 } },
    });
    const account = doc({
      learning: { v: 1, aliases: {}, shelf: { susu: [7] }, cooked: { "nasi-goreng": 3 } },
    });
    const m = mergeDocs(device, account);
    expect(m.learning.shelf.susu).toEqual([7, 5]);
    expect(m.learning.cooked["nasi-goreng"]).toBe(3);
  });
});

describe("decideSync", () => {
  it("pushes when the account is empty", () => {
    expect(decideSync({ updatedAt: 5 }, null, true)).toBe("push");
  });
  it("merges the first time a user signs in on a device", () => {
    expect(decideSync({ updatedAt: 5 }, { updatedAt: 9 }, true)).toBe("merge");
  });
  it("then the newer copy wins", () => {
    expect(decideSync({ updatedAt: 5 }, { updatedAt: 9 }, false)).toBe("pull");
    expect(decideSync({ updatedAt: 9 }, { updatedAt: 5 }, false)).toBe("push");
    expect(decideSync({ updatedAt: 5 }, { updatedAt: 5 }, false)).toBe("none");
  });
});
