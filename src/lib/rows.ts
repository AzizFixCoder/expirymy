import type { ReceiptRow } from "../ai/receiptParser";
import type { ScanQuality } from "../ai/scanQuality";

/** A review row; scanId marks rows from one scan, so a re-read can replace them;
 * est marks an expiry date the app suggested. */
export type Row = ReceiptRow & { scanId?: number; est?: boolean };

/** "YYYY-MM-DD" for today + n days, in local time. */
export function dateIn(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export const QUICK_DATES: [string, number][] = [
  ["3 days", 3],
  ["1 week", 7],
  ["2 weeks", 14],
  ["1 month", 30],
];
export const rowInvalid = (r: Row) =>
  !r.name.trim() || !(+r.qty > 0) || +r.cost < 0 || (!r.unknown && !r.date);

export const emptyRow = (): Row => ({
  name: "",
  qty: "1",
  unit: "pcs",
  cost: "",
  date: "",
  unknown: true,
});

export type ScanState =
  | { status: "idle" }
  | { status: "scanning"; stage: string; percent: number }
  | {
      status: "done";
      found: number;
      matched: number;
      quality: ScanQuality;
      total: number | null;
      source: "device" | "cloud";
      canAskCloud: boolean;
      cloudNote?: string;
    }
  | { status: "error"; message: string; canAskCloud?: boolean; cloudNote?: string };
