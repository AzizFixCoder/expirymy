// Turns raw OCR text from a Malaysian grocery receipt into editable item rows.
// Handles the common layouts of Lotus's, Mydin, AEON, Giant, 99 Speedmart,
// Jaya Grocer and kedai runcit receipts:
//
//   GARDENIA ROTI PUTIH 400G        3.20 SR
//   2 X 1.50                         3.00
//   9556001234567 SUSU DL 1L         7.90
//   AYAM SEGAR 0.856KG @ 10.90/KG    9.33
//   DISKAUN                         -1.00

import { getFoodEntry, matchFood, normalize, type FoodEntry } from "./foodDictionary";

export type ReceiptRow = {
  name: string;
  qty: string;
  unit: string;
  cost: string;
  date: string;
  unknown: boolean;
  /** Set when the row was filled in by the AI, for the review UI. */
  ai?: {
    raw: string;
    /** The name the AI suggested, to tell later whether the user corrected it. */
    suggested: string;
    confidence: number;
    storage?: string;
    shelfDays?: number;
    /** Filled in from this household's own earlier corrections. */
    learned?: boolean;
  };
};

/** What the parser can ask of the household's learned corrections (see learning.ts). */
export interface LearningMemory {
  /** A product name the user saved earlier for this cleaned receipt line. */
  alias(cleanedLine: string): { name: string; key?: string; unit?: string } | undefined;
  /** This household's usual shelf life for a food, when it differs from the default. */
  shelfDays(key: string): number | undefined;
}

// Lines that are never products.
const SKIP_WORDS = [
  "total", "subtotal", "sub total", "jumlah", "jumlah besar", "grand total", "cash", "tunai",
  "change", "baki", "bayaran", "payment", "visa", "mastercard", "debit", "credit", "kad",
  "card", "tng", "touch n go", "ewallet", "e-wallet", "duitnow", "boost", "grabpay",
  "rounding", "pembundaran", "gst", "sst", "tax", "cukai", "service charge", "invoice",
  "receipt", "resit", "tel", "fax", "no.", "sdn bhd", "bhd", "reg", "cashier", "juruwang",
  "counter", "kaunter", "member", "ahli", "points", "mata", "thank", "terima kasih",
  "item(s)", "items", "qty", "barang", "tarikh", "date", "time", "masa", "pos",
  "www", "http", ".com", "jalan", "taman", "lot ", "selangor", "kuala lumpur", "johor",
  "penang", "perak", "kedah", "melaka", "pahang", "sabah", "sarawak", "terengganu",
  "kelantan", "negeri sembilan", "perlis", "putrajaya", "labuan", "customer copy",
  "salinan", "refund", "goods sold", "barang yang", "exchange", "tukar", "voucher",
  "saving", "jimat", "you saved", "anda jimat", "net", "bersih",
];

// Total lines: their amount is used to double-check the items we read.
const TOTAL_NORMALIZED = ["total", "subtotal", "jumlah", "amaun", "amount due"].map((w) => ` ${w} `);
// ...but not these "totals", which are counts, savings, or adjustments.
const NOT_A_TOTAL_NORMALIZED = [
  "item", "items", "qty", "kuantiti", "barang", "saving", "savings", "jimat", "disc", "diskaun",
  "discount", "rounding", "pembundaran", "tax", "sst", "gst", "cukai", "mata", "points", "change", "baki",
].map((w) => ` ${w} `);
/** Rounding to 5 sen can move the total by up to 4 sen. */
const TOTAL_TOLERANCE = 0.05;

const DISCOUNT_NORMALIZED = ["diskaun", "discount", "disc", "promo", "less", "potongan", "rebat", "rebate"].map(
  (w) => ` ${w} `,
);

/** Price at line end, optionally followed by an SST tax code (SR, ZR, S, Z, E, T). */
const PRICE_AT_END = /(-?\d{1,4}[.,]\d{2})\s*-?\s*(?:[A-Z]{1,2}\*?|\*)?\s*$/;
/** "2 X 1.50", "2X1.50", "2 @ 1.50", "QTY 2". */
const MULTIPLY = /^\s*(\d{1,3})\s*[xX@*]\s*(?:RM\s*)?(\d{1,4}[.,]\d{2})/;
/** Weighed item: "0.856KG @ 10.90/KG". */
const WEIGHT = /(\d+[.,]\d{1,3})\s*(KG|G)\s*[@xX]/i;
/** Pack size inside a product name: "400G", "1L", "1.5KG", "10S", "10'S", "6PCS", "250ML". */
const PACK = /(\d+(?:[.,]\d+)?)\s*(KG|G|GM|GR|ML|L|LTR|S|'S|PCS|PC|BIJI|BJ)\b/i;
const BARCODE = /\b\d{8,14}\b/g;

function toNumber(s: string): number {
  return parseFloat(s.replace(",", "."));
}

function money(n: number): string {
  return (Math.round(n * 100) / 100).toFixed(2);
}

const SKIP_NORMALIZED = SKIP_WORDS.map((w) => ` ${normalize(w)} `);

/** Whole-word check, so "tel" skips "TEL: 03-..." but not "TELUR". */
function hasWord(line: string, words: string[]): boolean {
  const l = ` ${normalize(line)} `;
  return words.some((w) => l.includes(w));
}

function isNoise(line: string): boolean {
  if (!/[a-z]{2,}/i.test(line)) return true; // no real word
  if (/\d{1,2}[/-]\d{1,2}[/-]\d{2,4}/.test(line)) return true; // a date
  if (/\d{1,2}:\d{2}/.test(line)) return true; // a time
  return hasWord(line, SKIP_NORMALIZED);
}

function titleCase(s: string): string {
  return s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

/** Remove barcodes, prices, pack sizes and stray symbols from a product line. */
export function cleanName(line: string): string {
  return line
    .replace(BARCODE, " ")
    .replace(PRICE_AT_END, " ")
    .replace(WEIGHT, " ")
    .replace(/@\s*\d+[.,]\d{2}\s*\/?\s*(kg|g)?/gi, " ")
    .replace(PACK, " ")
    .replace(/\bRM\b/gi, " ")
    .replace(/[^A-Za-z0-9&' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function packSize(line: string, entry?: FoodEntry): { qty: number; unit: string } | null {
  const w = line.match(WEIGHT);
  if (w) {
    const n = toNumber(w[1]);
    return w[2].toUpperCase() === "KG" ? { qty: Math.round(n * 1000), unit: "g" } : { qty: n, unit: "g" };
  }
  const m = line.match(PACK);
  if (!m) return null;
  const n = toNumber(m[1]);
  const u = m[2].toUpperCase().replace("'", "");
  if (u === "KG") return entry?.unit === "kg" ? { qty: n, unit: "kg" } : { qty: Math.round(n * 1000), unit: "g" };
  if (u === "G" || u === "GM" || u === "GR") return { qty: n, unit: "g" };
  if (u === "L" || u === "LTR") return entry?.unit === "L" ? { qty: n, unit: "L" } : { qty: Math.round(n * 1000), unit: "ml" };
  if (u === "ML") return { qty: n, unit: "ml" };
  return { qty: n, unit: "pcs" }; // S, 'S, PCS, PC, BIJI
}

/** YYYY-MM-DD in local time, `days` from `from`. */
export function addDays(from: Date, days: number): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export type TotalCheck = {
  /** Sum of the item rows we read. */
  items: number;
  /** The receipt's own total closest to that sum, or null if none was found. */
  receipt: number | null;
  /** true: the items add up to the receipt; false: something was missed or misread. */
  matches: boolean | null;
};

export type ParseResult = {
  rows: ReceiptRow[];
  /** Lines that looked like items but could not be read reliably. */
  skipped: string[];
  total: TotalCheck;
};

export function parseReceipt(
  text: string,
  today = new Date(),
  memory?: LearningMemory,
): ParseResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const rows: ReceiptRow[] = [];
  const skipped: string[] = [];
  const totals: number[] = [];
  let pendingName: string | null = null; // product name whose price is on the next line

  for (const line of lines) {
    // Total lines are kept for checking, never read as products.
    if (hasWord(line, TOTAL_NORMALIZED)) {
      const p = line.match(PRICE_AT_END);
      if (p && !hasWord(line, NOT_A_TOTAL_NORMALIZED)) totals.push(Math.abs(toNumber(p[1])));
      pendingName = null;
      continue;
    }

    // Discount lines reduce the previous item's cost.
    if (hasWord(line, DISCOUNT_NORMALIZED)) {
      const p = line.match(PRICE_AT_END);
      const prev = rows[rows.length - 1];
      if (p && prev) prev.cost = money(Math.max(0, +prev.cost - Math.abs(toNumber(p[1]))));
      continue;
    }

    // "2 X 1.50   3.00" belongs to the item above (or the pending name).
    const mult = line.match(MULTIPLY);
    if (mult && !/[a-z]{3,}/i.test(line.replace(/rm/i, ""))) {
      const count = +mult[1];
      const unitPrice = toNumber(mult[2]);
      const target = pendingName ? null : rows[rows.length - 1];
      if (pendingName) {
        rows.push(makeRow(pendingName, count * unitPrice, today, memory, count));
        pendingName = null;
      } else if (target) {
        // Pack size is per unit: 2 x telur 10S = 20 pcs.
        const perPack = target.unit !== "pcs" || PACK.test(target.ai?.raw ?? "");
        target.qty = String(perPack ? (+target.qty || 1) * count : count);
        target.cost = money(count * unitPrice);
      }
      continue;
    }

    const price = line.match(PRICE_AT_END);

    // Price alone on the line after a product name.
    if (price && pendingName && !/[a-z]{2,}/i.test(line.replace(/(RM|SR|ZR)/gi, ""))) {
      const v = toNumber(price[1]);
      if (v >= 0) rows.push(makeRow(pendingName, v, today, memory));
      pendingName = null;
      continue;
    }

    if (isNoise(line)) {
      pendingName = null;
      continue;
    }

    if (!price) {
      // A name with its price on the following line.
      if (cleanName(line).length >= 3) pendingName = line;
      continue;
    }

    const value = toNumber(price[1]);
    if (value < 0) continue;
    let name = line;
    if (cleanName(line).length < 3 && pendingName) name = `${pendingName} ${line}`;
    pendingName = null;
    if (cleanName(name).length < 3) {
      skipped.push(line);
      continue;
    }
    rows.push(makeRow(name, value, today, memory));
  }

  const merged = mergeDuplicates(rows);
  return { rows: merged, skipped, total: checkTotal(merged, totals) };
}

function checkTotal(rows: ReceiptRow[], totals: number[]): TotalCheck {
  const items = +money(rows.reduce((sum, r) => sum + (+r.cost || 0), 0));
  if (!totals.length) return { items, receipt: null, matches: null };
  const receipt = totals.reduce((best, t) => (Math.abs(t - items) < Math.abs(best - items) ? t : best));
  return { items, receipt, matches: Math.abs(receipt - items) <= TOTAL_TOLERANCE };
}

function makeRow(
  rawLine: string,
  cost: number,
  today: Date,
  memory?: LearningMemory,
  count?: number,
): ReceiptRow {
  const cleaned = cleanName(rawLine);
  // The household's own correction for this exact line beats the dictionary.
  const learned = memory?.alias(normalize(cleaned));
  const match = learned ? null : matchFood(cleaned);
  const entry = learned ? (learned.key ? getFoodEntry(learned.key) : undefined) : match?.entry;
  const pack = packSize(rawLine, entry);
  const shelfDays = entry ? (memory?.shelfDays(entry.key) ?? entry.shelfDays) : undefined;

  let qty = pack?.qty ?? 1;
  let unit = pack?.unit ?? learned?.unit ?? entry?.unit ?? "pcs";
  if (count && count > 1) qty = pack ? pack.qty * count : count;
  if (!pack && !learned?.unit && entry?.unit === "slices") {
    qty = 10; // a typical loaf
    unit = "slices";
  }

  const name = learned?.name ?? (entry ? displayName(entry.name, cleaned) : titleCase(cleaned));
  return {
    name,
    qty: String(qty),
    unit,
    cost: money(cost),
    date: shelfDays !== undefined ? addDays(today, shelfDays) : "",
    unknown: shelfDays === undefined,
    ai: {
      raw: rawLine,
      suggested: name,
      confidence: learned ? 1 : match ? Math.round(match.confidence * 100) / 100 : 0,
      storage: entry?.storage,
      shelfDays,
      learned: !!learned || undefined,
    },
  };
}

/** Keep a useful brand or variant word from the receipt: "Telur" + "kampung". */
function displayName(base: string, cleaned: string): string {
  const keep = ["kampung", "gred a", "gred b", "omega", "wholemeal", "gandum", "segar", "organik", "organic", "merah", "hijau", "putih"];
  const c = cleaned.toLowerCase();
  const extra = keep.find((k) => c.includes(k) && !base.toLowerCase().includes(k));
  return extra ? `${base} ${extra}` : base;
}

/** Same product scanned twice becomes one row. */
function mergeDuplicates(rows: ReceiptRow[]): ReceiptRow[] {
  const out: ReceiptRow[] = [];
  for (const r of rows) {
    const same = out.find((o) => o.name === r.name && o.unit === r.unit && o.date === r.date);
    if (same) {
      same.qty = String(+same.qty + +r.qty);
      same.cost = money(+same.cost + +r.cost);
    } else out.push(r);
  }
  return out;
}
