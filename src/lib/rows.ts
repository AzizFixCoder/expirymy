import type { ReceiptRow } from "../ai/receiptParser";
import type { ScanQuality } from "../ai/scanQuality";

/** A review row; scanId marks rows from one scan, so a re-read can replace them. */
export type Row = ReceiptRow & { scanId?: number };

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
