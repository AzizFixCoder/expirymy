// Accuracy report on REAL receipt photos: npm run eval
//
// Put photos in tests/ai/receipts/ (git-ignored: receipts are private).
// Optionally add the right answers next to a photo, same name + .json:
//   { "total": 32.43, "items": [{ "cost": 3.20, "key": "roti" }, { "cost": 13.00 }] }
// "key" is the food dictionary key the item should match (leave it out for non-food).
//
// Without answers, the report still says whether each receipt's items add up
// to its printed total: the strongest label-free signal of a correct reading.
//
// Note: this runs Tesseract in Node on the photo as-is. The app also
// contrast-stretches the photo and may re-read it with an adaptive threshold,
// so the app should do at least as well as this report.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { createWorker, OEM, PSM } from "tesseract.js";
import { describe, it } from "vitest";
import { matchFood } from "../../../src/ai/foodDictionary";
import { parseReceipt } from "../../../src/ai/receiptParser";
import { assessScan } from "../../../src/ai/scanQuality";

const DIR = path.resolve(__dirname, "../receipts");
const PHOTO = /\.(jpe?g|png|webp)$/i;

type Expected = { total?: number; items?: { cost: number; key?: string }[] };

/** The bundled language file, e.g. node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz */
function languageFile(lang: string): string {
  const dir = path.dirname(createRequire(import.meta.url).resolve(`@tesseract.js-data/${lang}/package.json`));
  return path.join(dir, "4.0.0_best_int", `${lang}.traineddata.gz`);
}

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : "-");

describe("receipt accuracy on real photos", () => {
  it("reports", { timeout: 30 * 60 * 1000 }, async () => {
    const photos = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => PHOTO.test(f)).sort() : [];
    if (!photos.length) {
      console.log(`\nNo receipt photos in ${DIR}. Add JPG/PNG photos there and run npm run eval again.\n`);
      return;
    }

    // Each language lives in its own package; point Tesseract at a merged folder.
    const langs = fs.mkdtempSync(path.join(DIR, ".lang-"));
    for (const lang of ["eng", "msa"]) {
      fs.copyFileSync(languageFile(lang), path.join(langs, `${lang}.traineddata.gz`));
    }
    const worker = await createWorker(["eng", "msa"], OEM.LSTM_ONLY, { langPath: langs, cachePath: langs });
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_COLUMN, preserve_interword_spaces: "1" });

    const report: Record<string, unknown>[] = [];
    let totalsMatched = 0;
    let costsExpected = 0;
    let costsFound = 0;
    let keysExpected = 0;
    let keysRight = 0;
    try {
      for (const photo of photos) {
        const { data } = await worker.recognize(path.join(DIR, photo));
        const parsed = parseReceipt(data.text);
        const quality = assessScan(parsed, data.confidence);
        if (parsed.total.matches) totalsMatched++;

        const answerFile = path.join(DIR, photo.replace(PHOTO, ".json"));
        const expected: Expected | null = fs.existsSync(answerFile)
          ? JSON.parse(fs.readFileSync(answerFile, "utf8"))
          : null;
        let found = 0;
        let right = 0;
        let withKey = 0;
        if (expected?.items) {
          const unused = [...parsed.rows];
          for (const item of expected.items) {
            const i = unused.findIndex((r) => Math.abs(+r.cost - item.cost) < 0.005);
            if (i < 0) continue;
            found++;
            if (item.key) {
              withKey++;
              if (matchFood(unused[i].name)?.entry.key === item.key) right++;
            }
            unused.splice(i, 1);
          }
          costsExpected += expected.items.length;
          costsFound += found;
          keysExpected += expected.items.filter((i) => i.key).length;
          keysRight += right;
        }

        report.push({
          photo,
          ocr: Math.round(data.confidence),
          level: quality.level,
          rows: parsed.rows.length,
          totalMatches: parsed.total.matches,
          itemsSum: parsed.total.items,
          receiptTotal: parsed.total.receipt,
          pricesFound: expected?.items ? `${found}/${expected.items.length}` : "-",
          namesRight: expected?.items ? `${right}/${withKey}` : "-",
        });
        fs.writeFileSync(path.join(DIR, photo.replace(PHOTO, ".ocr.txt")), data.text);
      }
    } finally {
      await worker.terminate();
      fs.rmSync(langs, { recursive: true, force: true });
    }

    console.table(report);
    console.log(
      [
        `Receipts: ${photos.length}`,
        `Items add up to the printed total: ${totalsMatched}/${photos.length} (${pct(totalsMatched, photos.length)})`,
        `Prices found (receipts with answers): ${costsFound}/${costsExpected} (${pct(costsFound, costsExpected)})`,
        `Names matched to the right food: ${keysRight}/${keysExpected} (${pct(keysRight, keysExpected)})`,
        `OCR text saved next to each photo as .ocr.txt, to see what was misread.`,
      ].join("\n"),
    );
    fs.writeFileSync(path.join(DIR, "report.json"), JSON.stringify(report, null, 2));
  });
});
