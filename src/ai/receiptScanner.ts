// On-device receipt OCR. The photo is read inside the user's browser with
// Tesseract.js; it is never uploaded to a server. Tesseract's engine and the
// English + Malay language files are downloaded once from a CDN and cached.

import { parseReceipt, type LearningMemory, type ParseResult } from "./receiptParser";

export type ScanProgress = { stage: string; percent: number };

/**
 * Prepare the photo for OCR: scale small photos up and large ones down,
 * convert to greyscale and stretch the contrast so faint thermal print reads
 * better.
 */
async function preprocess(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error(
      "This photo format can't be read in the browser. Please use a JPG or PNG (iPhone: Settings → Camera → Formats → Most Compatible).",
    );
  });
  const targetWidth = Math.min(2000, Math.max(1200, bitmap.width));
  const scale = targetWidth / bitmap.width;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  let min = 255;
  let max = 0;
  for (let i = 0; i < d.length; i += 4) {
    const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    d[i] = g;
    if (g < min) min = g;
    if (g > max) max = g;
  }
  const range = Math.max(1, max - min);
  for (let i = 0; i < d.length; i += 4) {
    const v = ((d[i] - min) / range) * 255;
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export type ScanResult = ParseResult & { text: string; ocrConfidence: number };

export async function scanReceipt(
  file: File,
  onProgress?: (p: ScanProgress) => void,
  memory?: LearningMemory,
): Promise<ScanResult> {
  onProgress?.({ stage: "Preparing photo", percent: 5 });
  const canvas = await preprocess(file);

  onProgress?.({ stage: "Loading reader", percent: 10 });
  // Loaded only when a receipt is scanned, so it does not slow down the app.
  const { createWorker, PSM, OEM } = await import("tesseract.js");
  const worker = await createWorker(["eng", "msa"], OEM.LSTM_ONLY, {
    logger: (m) => {
      if (m.status === "recognizing text") {
        onProgress?.({ stage: "Reading receipt", percent: 30 + Math.round(m.progress * 65) });
      } else if (m.status.startsWith("loading")) {
        onProgress?.({ stage: "Loading reader", percent: 10 + Math.round(m.progress * 20) });
      }
    },
  });
  try {
    // A receipt is one column of text.
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_COLUMN, preserve_interword_spaces: "1" });
    const { data } = await worker.recognize(canvas);
    onProgress?.({ stage: "Matching groceries", percent: 98 });
    const parsed = parseReceipt(data.text, new Date(), memory);
    return { ...parsed, text: data.text, ocrConfidence: data.confidence };
  } finally {
    await worker.terminate();
  }
}
