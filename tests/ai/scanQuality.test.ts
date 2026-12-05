import { describe, expect, it } from "vitest";
import { parseReceipt } from "../../src/ai/receiptParser";
import { assessScan, pickBetter } from "../../src/ai/scanQuality";

const TODAY = new Date(2026, 11, 5);
const assess = (text: string, ocr = 90) => assessScan(parseReceipt(text, TODAY), ocr);

describe("assessScan", () => {
  it("is good when items are recognised and add up to the total", () => {
    const q = assess("ROTI 3.20\nTELUR 10S 6.50\nTOTAL 9.70");
    expect(q).toEqual({ level: "good", reasons: [], needsSecondOpinion: false });
  });

  it("asks for a check when the total doesn't match", () => {
    const q = assess("ROTI 3.20\nTELUR 10S 6.50\nTOTAL 15.10");
    expect(q.level).toBe("check");
    expect(q.reasons[0]).toContain("RM 15.10");
    expect(q.needsSecondOpinion).toBe(true);
  });

  it("asks for a check when there is no total to compare", () => {
    expect(assess("ROTI 3.20\nTELUR 10S 6.50").level).toBe("check");
  });

  it("asks for a check when many items are unrecognised", () => {
    const q = assess("ROTI 3.20\nXYZ PENCUCI 4.00\nQQQ WIDGET 1.00\nTOTAL 8.20");
    expect(q.level).toBe("check");
    expect(q.reasons.join(" ")).toContain("2 of 3 items");
  });

  it("is poor when the photo is hard to read", () => {
    expect(assess("ROTI 3.20\nTOTAL 3.20", 40).level).toBe("poor");
  });

  it("is poor when nothing was found", () => {
    expect(assess("TOTAL 3.20").level).toBe("poor");
  });
});

describe("pickBetter", () => {
  const reading = (text: string, ocr: number) => {
    const parsed = parseReceipt(text, TODAY);
    return { ...parsed, ocrConfidence: ocr, quality: assessScan(parsed, ocr) };
  };

  it("prefers the reading whose items add up to the total, even if less confident", () => {
    const missed = reading("ROTI 3.20\nTOTAL 9.70", 88);
    const complete = reading("ROTI 3.20\nTELUR 10S 6.50\nTOTAL 9.70", 70);
    expect(pickBetter(missed, complete)).toBe(complete);
    expect(pickBetter(complete, missed)).toBe(complete);
  });

  it("falls back to the clearer text when both are equally checked", () => {
    const a = reading("ROTI 3.20", 60);
    const b = reading("ROTI 3.20", 80);
    expect(pickBetter(a, b)).toBe(b);
  });
});
