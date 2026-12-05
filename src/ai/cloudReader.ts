// The cloud reader's answer (api/scan-receipt.ts), turned back into plain
// receipt lines. Running those through the same parser as on-device OCR means
// the cloud result gets the same dictionary matching, household learning,
// shelf lives and total check, and the two readings can be compared fairly.

export type CloudItem = { name: string; count: number; unitPrice: number | null; lineTotal: number };
export type CloudReceipt = { isReceipt: boolean; items: CloudItem[]; total: number | null };

/** Words that would make the parser treat a product line as a discount or total. */
const CONTROL_WORDS =
  /\b(promo|disc|diskaun|discount|less|potongan|rebat|rebate|total|subtotal|jumlah|amaun)\b/gi;

export function cloudToText(receipt: CloudReceipt): string {
  const lines: string[] = [];
  for (const item of receipt.items) {
    const name = item.name.replace(CONTROL_WORDS, " ").replace(/\s+/g, " ").trim();
    if (!name) continue;
    lines.push(`${name} ${item.lineTotal.toFixed(2)}`);
    if (item.count > 1) {
      const unit = item.unitPrice ?? item.lineTotal / item.count;
      lines.push(`${item.count} X ${unit.toFixed(2)} ${item.lineTotal.toFixed(2)}`);
    }
  }
  if (receipt.total !== null) lines.push(`TOTAL ${receipt.total.toFixed(2)}`);
  return lines.join("\n");
}
