// POST /api/scan-receipt: a second opinion on a hard receipt.
// The app calls this only when its on-device reading doesn't check out, and
// only after the user asks for it. The photo is sent to Gemini and is not
// stored by ExpiryMY.
//
// Body: { image: base64 JPEG/PNG/WebP, mimeType }
// Reply: { isReceipt, items: [{ name, count, unitPrice, lineTotal }], total }

import { GeminiError, generateJson } from "./_lib/gemini.js";
import { guard, json, readJson } from "./_lib/guard.js";

/** ~1.8 MB photo as base64; the app sends about 300-600 KB. */
const MAX_BYTES = 2_500_000;
const MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_ITEMS = 80;

const SYSTEM = `You read photos of Malaysian grocery receipts (Lotus's, Mydin, AEON, Giant, 99 Speedmart, Jaya Grocer, kedai runcit). Text may be in English or Malay.
Return every purchased product line, top to bottom:
- name: the product text exactly as printed, including brand and pack size (e.g. "GARDENIA ROTI PUTIH 400G"); drop barcodes, prices and tax codes.
- count: how many were bought (from "2 X 1.50" lines or a quantity column); 1 if not shown. For items sold by weight, count is 1.
- unitPrice: the price of one, or null if not shown.
- lineTotal: what was paid for this line in RM, after any discount printed directly under it.
Do not return totals, subtotals, rounding, tax, payment, change, discounts on the whole bill, or member points as products.
total: the final amount to pay printed on the receipt (TOTAL / JUMLAH), or null if it is not visible.
isReceipt: false if the photo is not a shopping receipt; then return no items.
Never invent items or prices you cannot read.`;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    isReceipt: { type: "BOOLEAN" },
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          count: { type: "INTEGER" },
          unitPrice: { type: "NUMBER", nullable: true },
          lineTotal: { type: "NUMBER" },
        },
        required: ["name", "count", "lineTotal"],
      },
    },
    total: { type: "NUMBER", nullable: true },
  },
  required: ["isReceipt", "items"],
};

type CloudItem = { name: string; count: number; unitPrice: number | null; lineTotal: number };
type CloudReceipt = { isReceipt: boolean; items: CloudItem[]; total: number | null };

const money = (n: unknown): number | null =>
  typeof n === "number" && Number.isFinite(n) && n >= 0 && n < 100000 ? Math.round(n * 100) / 100 : null;

/** Never pass the model's output on unchecked. */
function sanitize(raw: Partial<CloudReceipt> | null): CloudReceipt {
  const items: CloudItem[] = [];
  for (const it of Array.isArray(raw?.items) ? raw.items.slice(0, MAX_ITEMS) : []) {
    const name = typeof it?.name === "string" ? it.name.replace(/\s+/g, " ").trim().slice(0, 80) : "";
    const lineTotal = money(it?.lineTotal);
    if (!name || lineTotal === null) continue;
    const count = Number.isInteger(it.count) && it.count > 0 && it.count < 1000 ? it.count : 1;
    items.push({ name, count, unitPrice: money(it.unitPrice), lineTotal });
  }
  return { isReceipt: raw?.isReceipt !== false, items, total: money(raw?.total) };
}

export async function POST(req: Request): Promise<Response> {
  const blocked = await guard(req, {
    name: "scan-receipt",
    limit: 8,
    windowMs: 10 * 60 * 1000,
    maxBytes: MAX_BYTES,
  });
  if (blocked) return blocked;

  const body = await readJson<{ image?: unknown; mimeType?: unknown }>(req, MAX_BYTES);
  const image = typeof body?.image === "string" ? body.image : "";
  const mimeType = typeof body?.mimeType === "string" ? body.mimeType : "";
  if (!image || !/^[A-Za-z0-9+/=]+$/.test(image) || !MIME_TYPES.includes(mimeType)) {
    return json({ error: "Send a JPG, PNG or WebP photo" }, 400);
  }

  try {
    const result = await generateJson<Partial<CloudReceipt>>({
      system: SYSTEM,
      parts: [{ inlineData: { mimeType, data: image } }, { text: "Read this receipt." }],
      schema: SCHEMA,
      temperature: 0,
      timeoutMs: 30000,
    });
    return json(sanitize(result));
  } catch (err) {
    if (err instanceof GeminiError) return json({ error: err.message }, err.status);
    console.error("scan-receipt failed", err);
    return json({ error: "AI service error" }, 502);
  }
}
