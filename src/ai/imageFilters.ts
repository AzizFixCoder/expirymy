// Pixel filters for receipt photos, on RGBA pixel arrays (ImageData.data).
// Pure functions, so they can be tested without a browser.

/** Greyscale, then stretch the contrast to the full 0-255 range. In place. */
export function greyStretch(d: Uint8ClampedArray): void {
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
}

/**
 * Bradley adaptive threshold: each pixel becomes black when it is darker than
 * the average of its neighbourhood by more than `t`. Unlike one global
 * threshold, this survives shadows, uneven light and faded thermal print.
 * Expects a greyscale image (R = G = B). In place.
 */
export function adaptiveThreshold(d: Uint8ClampedArray, width: number, height: number, t = 0.15): void {
  // Integral image of the grey values: sum of everything above-left of (x, y).
  const integral = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += d[(y * width + x) * 4];
      integral[(y + 1) * (width + 1) + x + 1] = integral[y * (width + 1) + x + 1] + row;
    }
  }
  const half = Math.max(7, Math.round(width / 32)); // window ~1/16 of the width
  for (let y = 0; y < height; y++) {
    const y1 = Math.max(0, y - half);
    const y2 = Math.min(height, y + half + 1);
    for (let x = 0; x < width; x++) {
      const x1 = Math.max(0, x - half);
      const x2 = Math.min(width, x + half + 1);
      const count = (x2 - x1) * (y2 - y1);
      const sum =
        integral[y2 * (width + 1) + x2] -
        integral[y1 * (width + 1) + x2] -
        integral[y2 * (width + 1) + x1] +
        integral[y1 * (width + 1) + x1];
      const i = (y * width + x) * 4;
      const v = d[i] * count <= sum * (1 - t) ? 0 : 255;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
  }
}
