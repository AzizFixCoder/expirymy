// Receipt parser tests. The receipts below are SYNTHETIC: typed by hand to copy
// common Malaysian layouts. Add real OCR output from scanned receipts to
// tests/ai/fixtures as you collect them; those are what keep the parser honest.

import { describe, expect, it } from "vitest";
import { parseReceipt } from "../../src/ai/receiptParser";

const TODAY = new Date(2026, 11, 5); // 5 Dec 2026, local time

describe("parseReceipt: hypermarket layout", () => {
  const receipt = `
LOTUS'S STORES (MALAYSIA) SDN BHD
TEL: 03-1234 5678
GARDENIA ROTI PUTIH 400G        3.20 SR
TELUR AYAM GRED A 10S            6.50
2 X 6.50                        13.00
9556001234567 SUSU DL 1L         7.90
AYAM SEGAR 0.856KG @ 10.90/KG    9.33
DISKAUN                         -1.00
TOTAL                           32.43
TUNAI                           50.00
`;
  const { rows } = parseReceipt(receipt, TODAY);
  const find = (prefix: string) => rows.find((r) => r.name.startsWith(prefix));

  it("adds up to the receipt total", () => {
    expect(parseReceipt(receipt, TODAY).total).toMatchObject({ receipt: 32.43, matches: true });
  });

  it("finds the four products and ignores header and payment lines", () => {
    expect(rows).toHaveLength(4);
    expect(rows.every((r) => !r.unknown)).toBe(true);
  });

  it("reads a pack size from the product name", () => {
    expect(find("Roti")).toMatchObject({ qty: "400", unit: "g", cost: "3.20", date: "2026-12-09" });
  });

  it("applies a '2 X' line to the item above, per pack", () => {
    expect(find("Telur")).toMatchObject({ qty: "20", unit: "pcs", cost: "13.00" });
  });

  it("strips a barcode and converts litres for a ml item", () => {
    expect(find("Susu")).toMatchObject({ qty: "1000", unit: "ml", cost: "7.90" });
  });

  it("reads a weighed item and subtracts the discount from it", () => {
    expect(find("Ayam")).toMatchObject({ qty: "856", unit: "g", cost: "8.33", date: "2026-12-07" });
  });

  it("does not treat TELUR as the TEL: phone line", () => {
    expect(find("Telur")).toBeDefined();
  });
});

describe("parseReceipt: kedai runcit layout", () => {
  const receipt = `
99 SPEEDMART
RESIT
MAGGI KARI 5S
4.60
XYZ PENCUCI LANTAI 2L 8.90
JUMLAH 13.50
`;
  const { rows } = parseReceipt(receipt, TODAY);

  it("joins a name with its price on the next line", () => {
    expect(rows[0]).toMatchObject({ name: "Mee segera", qty: "5", unit: "pcs", cost: "4.60" });
  });

  it("keeps an unrecognised item for the user to check, without guessing a date", () => {
    const other = rows.find((r) => r.cost === "8.90");
    expect(other).toMatchObject({ unknown: true, date: "" });
  });

  it("skips the total", () => {
    expect(rows).toHaveLength(2);
  });
});

describe("parseReceipt: duplicates", () => {
  it("merges the same product scanned twice", () => {
    const { rows } = parseReceipt("TOMATO 2.50\nTOMATO 2.50", TODAY);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: "Tomato", qty: "2", cost: "5.00" });
  });
});

describe("parseReceipt: total check", () => {
  const items = "ROTI 3.20\nTELUR 10S 6.50\n";

  it("confirms when the items add up to the receipt total", () => {
    const { total } = parseReceipt(`${items}SUB TOTAL 9.70\nROUNDING 0.00\nTOTAL 9.70`, TODAY);
    expect(total).toEqual({ items: 9.7, receipt: 9.7, matches: true });
  });

  it("allows for rounding to 5 sen", () => {
    const { total } = parseReceipt(`${items}TOTAL 9.71\nJUMLAH 9.70`, TODAY);
    expect(total.matches).toBe(true);
  });

  it("flags a missed item", () => {
    const { total } = parseReceipt(`${items}JUMLAH 15.10`, TODAY);
    expect(total).toEqual({ items: 9.7, receipt: 15.1, matches: false });
  });

  it("says so when there is no total", () => {
    expect(parseReceipt(items, TODAY).total.matches).toBeNull();
  });

  it("ignores item counts and savings, and never subtracts a total discount from an item", () => {
    const { rows, total } = parseReceipt(
      `${items}TOTAL ITEMS 2.00\nTOTAL DISKAUN -2.00\nTOTAL 9.70`,
      TODAY,
    );
    expect(rows.find((r) => r.name.startsWith("Telur"))?.cost).toBe("6.50");
    expect(total).toMatchObject({ receipt: 9.7, matches: true });
  });
});
