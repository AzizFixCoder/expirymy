// On-device receipt OCR. The photo is read inside the user's browser with
// Tesseract.js; it is never uploaded to a server.
//
// Availability: the OCR engine and the English + Malay language files are
// served by this site (/tesseract/, see vite.config.ts). If they can't be
// loaded, the public CDN is used instead. Language files are then cached in
// the browser, so later scans also work offline.
//
// Accuracy: a receipt is read once as a contrast-stretched greyscale photo.
// If that reading doesn't check out (see scanQuality.ts), it is read again
// with an adaptive threshold, which copes better with shadows and faded
// thermal print, and the more trustworthy reading is kept.

import type { Worker } from "tesseract.js";
import { cloudToText, type CloudReceipt } from "./cloudReader";
import { adaptiveThreshold, greyStretch } from "./imageFilters";
import { parseReceipt, type LearningMemory, type ParseResult } from "./receiptParser";
import { assessScan, pickBetter, type ScanQuality } from "./scanQuality";

export type ScanProgress = { stage: string; percent: number };
export type ScanResult = ParseResult & {
  text: string;
  ocrConfidence: number;
  quality: ScanQuality;
  /** Which reading won: 1 = normal, 2 = adaptive threshold. */
  pass: 1 | 2;
  /** Where the winning reading came from. */
  source: "device" | "cloud";
};

const LANGS = ["eng", "msa"];

/** Draw the photo scaled to a width OCR reads well (1200-2000 px). */
async function loadPhoto(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error(
      "This photo format can't be read in the browser. Please use a JPG or PNG (iPhone: Settings → Camera → Formats → Most Compatible).",
    );
  });
  const scale = Math.min(2000, Math.max(1200, bitmap.width)) / bitmap.width;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d", { willReadFrequently: true })!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

function filtered(source: HTMLCanvasElement, threshold: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  greyStretch(img.data);
  if (threshold) adaptiveThreshold(img.data, canvas.width, canvas.height);
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Self-hosted OCR files; absolute URLs because the worker runs from a blob. */
function selfHostedPaths() {
  const base = new URL(`${import.meta.env.BASE_URL}tesseract/`, window.location.href).href;
  return { workerPath: `${base}worker.min.js`, corePath: `${base}core`, langPath: `${base}lang` };
}

/** True when the script is really there: single-page hosts answer a missing file with index.html. */
async function scriptExists(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: "HEAD" });
    return res.ok && (res.headers.get("content-type") ?? "").includes("javascript");
  } catch {
    return false;
  }
}

async function startWorker(logger: (m: { status: string; progress: number }) => void): Promise<Worker> {
  const { createWorker, OEM } = await import("tesseract.js");
  const local = selfHostedPaths();
  if (await scriptExists(local.workerPath)) {
    try {
      return await createWorker(LANGS, OEM.LSTM_ONLY, { ...local, logger });
    } catch (err) {
      console.warn("Self-hosted OCR failed, using the CDN", err);
    }
  }
  return createWorker(LANGS, OEM.LSTM_ONLY, { logger }); // Tesseract's public CDN
}

export async function scanReceipt(
  file: File,
  onProgress?: (p: ScanProgress) => void,
  memory?: LearningMemory,
): Promise<ScanResult> {
  onProgress?.({ stage: "Preparing photo", percent: 5 });
  const photo = await loadPhoto(file);

  let pass: 1 | 2 = 1;
  onProgress?.({ stage: "Loading reader", percent: 10 });
  const worker = await startWorker((m) => {
    if (m.status === "recognizing text") {
      onProgress?.(
        pass === 1
          ? { stage: "Reading receipt", percent: 30 + Math.round(m.progress * 55) }
          : { stage: "Taking a closer look", percent: 85 + Math.round(m.progress * 12) },
      );
    } else if (m.status.startsWith("loading")) {
      onProgress?.({ stage: "Loading reader", percent: 10 + Math.round(m.progress * 20) });
    }
  });

  const read = async (canvas: HTMLCanvasElement, n: 1 | 2): Promise<ScanResult> => {
    const { data } = await worker.recognize(canvas);
    const parsed = parseReceipt(data.text, new Date(), memory);
    return {
      ...parsed,
      text: data.text,
      ocrConfidence: data.confidence,
      quality: assessScan(parsed, data.confidence),
      pass: n,
      source: "device",
    };
  };

  try {
    const { PSM } = await import("tesseract.js");
    // A receipt is one column of text.
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_COLUMN, preserve_interword_spaces: "1" });
    const first = await read(filtered(photo, false), 1);
    if (first.quality.level === "good") return first;

    pass = 2;
    const second = await read(filtered(photo, true), 2);
    return pickBetter(first, second);
  } finally {
    onProgress?.({ stage: "Matching groceries", percent: 98 });
    await worker.terminate();
  }
}

/** The cloud reader can't help right now; the on-device reading still stands. */
export class CloudUnavailableError extends Error {}

/** Confidence given to a cloud reading: it has no OCR score of its own. */
const CLOUD_CONFIDENCE = 95;

/** A smaller JPEG for upload: ~1600 px wide is plenty for a vision model. */
async function encodeForCloud(file: File): Promise<{ image: string; mimeType: string }> {
  const photo = await loadPhoto(file);
  const scale = Math.min(1, 1600 / photo.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(photo.width * scale);
  canvas.height = Math.round(photo.height * scale);
  canvas.getContext("2d")!.drawImage(photo, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
  if (!blob) throw new CloudUnavailableError("Couldn't prepare the photo for the cloud reader.");
  const dataUrl = await new Promise<string>((ok, fail) => {
    const reader = new FileReader();
    reader.onload = () => ok(String(reader.result));
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
  });
  return { image: dataUrl.slice(dataUrl.indexOf(",") + 1), mimeType: "image/jpeg" };
}

/**
 * Ask the free cloud reader (Gemini, via api/scan-receipt) for a second
 * opinion, and keep whichever reading is more trustworthy. Throws
 * CloudUnavailableError when the cloud can't help; the caller keeps the
 * on-device result, so scanning never depends on the cloud.
 */
export async function askCloud(
  file: File,
  local: ScanResult,
  memory?: LearningMemory,
): Promise<ScanResult> {
  const body = JSON.stringify(await encodeForCloud(file));
  let res: Response;
  try {
    res = await fetch(`${import.meta.env.BASE_URL}api/scan-receipt`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      signal: AbortSignal.timeout(40000),
    });
  } catch {
    throw new CloudUnavailableError("Couldn’t reach the cloud reader. Check your connection.");
  }
  const data = (await res.json().catch(() => null)) as (CloudReceipt & { error?: string }) | null;
  if (!res.ok || !data) {
    throw new CloudUnavailableError(
      res.status === 429
        ? "The free cloud reader is busy or has used today’s quota. Please check the items yourself."
        : "The cloud reader isn’t available right now. Please check the items yourself.",
    );
  }
  if (!data.isReceipt || !data.items?.length) {
    throw new CloudUnavailableError("The cloud reader couldn’t find any items on this photo either.");
  }

  const text = cloudToText(data);
  const parsed = parseReceipt(text, new Date(), memory);
  const cloud: ScanResult = {
    ...parsed,
    text,
    ocrConfidence: CLOUD_CONFIDENCE,
    quality: assessScan(parsed, CLOUD_CONFIDENCE),
    pass: local.pass,
    source: "cloud",
  };
  return pickBetter(cloud, local); // on a tie, the cloud reading wins
}
