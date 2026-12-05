import { describe, expect, it } from "vitest";
import { adaptiveThreshold, greyStretch } from "../../src/ai/imageFilters";

/** A greyscale RGBA image from a function of (x, y). */
function image(width: number, height: number, grey: (x: number, y: number) => number) {
  const d = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = grey(x, y);
      d[i + 3] = 255;
    }
  return d;
}
const at = (d: Uint8ClampedArray, width: number, x: number, y: number) => d[(y * width + x) * 4];

describe("greyStretch", () => {
  it("stretches the darkest pixel to black and the lightest to white", () => {
    const d = new Uint8ClampedArray([10, 10, 10, 255, 60, 60, 60, 255]);
    greyStretch(d);
    expect([d[0], d[4]]).toEqual([0, 255]);
  });
});

describe("adaptiveThreshold", () => {
  // Paper gets lighter from left (shadow, 120) to right (246). "Ink" is 60
  // darker than the paper around it, so ink on the right (162) is lighter
  // than bare paper on the left: no single global threshold separates them.
  const W = 64;
  const H = 16;
  const paper = (x: number) => 120 + x * 2;
  const isInk = (x: number, y: number) => y >= 6 && y <= 9 && ((x >= 8 && x <= 10) || (x >= 50 && x <= 52));
  const d = image(W, H, (x, y) => paper(x) - (isInk(x, y) ? 60 : 0));
  adaptiveThreshold(d, W, H);

  it("turns ink black on both the shadowed and the bright side", () => {
    expect(at(d, W, 9, 7)).toBe(0);
    expect(at(d, W, 51, 7)).toBe(0);
  });

  it("turns paper white on both sides", () => {
    expect(at(d, W, 30, 2)).toBe(255);
    expect(at(d, W, 2, 14)).toBe(255);
    expect(at(d, W, 60, 14)).toBe(255);
  });
});
