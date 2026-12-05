// How much to trust a receipt scan. The strongest check is free: if the
// items we read add up to the receipt's own total, every price was read and
// none was missed. This verdict tells the user what to double-check and, once
// a cloud reader exists, decides when a scan is worth sending to it.

import type { ParseResult } from "./receiptParser";

export type ScanQuality = {
  level: "good" | "check" | "poor";
  /** Short, user-facing reasons, most important first. */
  reasons: string[];
  /** Worth a second, more accurate reading (cloud), when one is available. */
  needsSecondOpinion: boolean;
};

/** Tesseract's 0-100 mean word confidence below which the text is unreliable. */
const POOR_OCR = 55;
/** Share of unrecognised items above which the scan needs checking. */
const UNKNOWN_SHARE = 0.3;

const rm = (n: number) => `RM ${n.toFixed(2)}`;

export function assessScan(result: ParseResult, ocrConfidence: number): ScanQuality {
  const poor: string[] = [];
  const check: string[] = [];
  const { rows, skipped, total } = result;

  if (!rows.length) poor.push("No items could be read from this photo.");
  if (ocrConfidence < POOR_OCR) poor.push("The photo is hard to read. Try a flatter, brighter photo.");

  if (rows.length) {
    if (total.matches === false && total.receipt !== null) {
      check.push(
        `Items add up to ${rm(total.items)}, but the receipt says ${rm(total.receipt)}. An item may be missing or misread.`,
      );
    } else if (total.matches === null) {
      check.push("Couldn’t find the receipt total to double-check the items.");
    }
    const unknown = rows.filter((r) => r.unknown).length;
    if (unknown / rows.length > UNKNOWN_SHARE) {
      check.push(`${unknown} of ${rows.length} items weren’t recognised.`);
    }
    if (skipped.length) check.push(`${skipped.length} line(s) couldn’t be read.`);
  }

  const level = poor.length ? "poor" : check.length ? "check" : "good";
  return { level, reasons: [...poor, ...check], needsSecondOpinion: level !== "good" };
}

type Candidate = ParseResult & { ocrConfidence: number; quality: ScanQuality };
const LEVEL_RANK = { good: 2, check: 1, poor: 0 } as const;

/**
 * Of two readings of the same receipt, the more trustworthy one: a total that
 * adds up beats everything, then the better verdict, then fewer unknown
 * items, then the clearer text.
 */
export function pickBetter<T extends Candidate>(a: T, b: T): T {
  const key = (c: T) => [
    c.total.matches === true ? 1 : 0,
    LEVEL_RANK[c.quality.level],
    -c.rows.filter((r) => r.unknown).length,
    c.ocrConfidence,
  ];
  const ka = key(a);
  const kb = key(b);
  for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] > kb[i] ? a : b;
  return a;
}
