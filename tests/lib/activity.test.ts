import { describe, expect, it } from "vitest";
import { makeActivity, normalizeActivity, reportTotals } from "../../src/lib/activity";

describe("normalizeActivity", () => {
  it("upgrades history saved with numeric ids and times", () => {
    const [a] = normalizeActivity(
      [
        {
          id: 17,
          action: "used 1 pcs of",
          food: "Telur",
          at: 0,
          type: "CONSUME",
          items: 1,
          value: 0.85,
        },
      ],
      "My kitchen",
    );
    expect(a).toMatchObject({
      id: "17",
      actor: "You",
      at: "1970-01-01T00:00:00.000Z",
      type: "CONSUME",
      qty: 1,
      value: 0.85,
      kitchen: "My kitchen",
    });
  });

  it("keeps current entries as they are, newest first, and drops broken ones", () => {
    const older = {
      ...makeActivity("You", "added", "Roti", "ADD"),
      at: "2026-12-01T00:00:00.000Z",
    };
    const newer = {
      ...makeActivity("You", "added", "Susu", "ADD", { kitchen: "Rumah" }),
      at: "2026-12-05T00:00:00.000Z",
    };
    const out = normalizeActivity([older, null, { food: "no type" }, newer], "My kitchen");
    expect(out.map((a) => a.food)).toEqual(["Susu", "Roti"]);
    expect(out[0].kitchen).toBe("Rumah");
    expect(out[1].kitchen).toBe("My kitchen");
  });
});

describe("reportTotals", () => {
  it("adds up used and wasted items and their value", () => {
    const t = reportTotals([
      makeActivity("You", "cooked", "Nasi goreng", "CONSUME", { qty: 3, value: 4.5 }),
      makeActivity("You", "discarded 1 pcs of", "Roti", "DISCARD", { qty: 1, value: 0.8 }),
      makeActivity("You", "added", "Susu", "ADD"),
    ]);
    expect(t).toEqual({ consumed: 3, wasted: 1, value: 4.5, wasteValue: 0.8 });
  });
});
