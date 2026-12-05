import { describe, expect, it } from "vitest";
import { cloudToText, type CloudReceipt } from "../../src/ai/cloudReader";
import { parseReceipt } from "../../src/ai/receiptParser";

const TODAY = new Date(2026, 11, 5);

describe("cloudToText", () => {
  const cloud: CloudReceipt = {
    isReceipt: true,
    items: [
      { name: "GARDENIA ROTI PUTIH 400G", count: 1, unitPrice: 3.2, lineTotal: 3.2 },
      { name: "TELUR AYAM GRED A 10S", count: 2, unitPrice: 6.5, lineTotal: 13 },
      { name: "AYAM SEGAR 0.856KG", count: 1, unitPrice: null, lineTotal: 8.33 },
      { name: "MILO PROMO PACK 1KG", count: 1, unitPrice: null, lineTotal: 21.9 },
    ],
    total: 46.43,
  };
  const { rows, total } = parseReceipt(cloudToText(cloud), TODAY);
  const find = (prefix: string) => rows.find((r) => r.name.startsWith(prefix));

  it("gives the same rows the on-device parser would", () => {
    expect(find("Roti")).toMatchObject({ qty: "400", unit: "g", cost: "3.20" });
    expect(find("Telur")).toMatchObject({ qty: "20", unit: "pcs", cost: "13.00" });
    expect(find("Ayam")).toMatchObject({ qty: "856", unit: "g", cost: "8.33" });
  });

  it("doesn't let a product name like 'PROMO PACK' act as a discount", () => {
    expect(rows).toHaveLength(4);
    expect(find("Ayam")?.cost).toBe("8.33");
  });

  it("checks the cloud's items against its own total", () => {
    expect(total).toMatchObject({ receipt: 46.43, matches: true });
  });

  it("works without a visible total", () => {
    const text = cloudToText({ ...cloud, total: null });
    expect(parseReceipt(text, TODAY).total.matches).toBeNull();
  });
});
