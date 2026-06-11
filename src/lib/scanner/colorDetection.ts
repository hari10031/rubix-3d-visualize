/**
 * Sticker color detection from camera frames.
 *
 * A frame is sampled on a 3×3 grid; each cell's pixels are averaged and the
 * mean color is classified into one of the six cube colors in HSV space.
 * White is separated first by low saturation, the chromatic colors by hue
 * bands. Red vs. orange is the hardest split on cheap webcams, so the red
 * band is kept deliberately narrow.
 */

import type { Face } from "@/types/cube";

export interface HSV {
  /** Hue in degrees, 0–360. */
  h: number;
  /** Saturation 0–1. */
  s: number;
  /** Value 0–1. */
  v: number;
}

export function rgbToHsv(r: number, g: number, b: number): HSV {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === rn) h = 60 * (((gn - bn) / d) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / d + 2);
    else h = 60 * ((rn - gn) / d + 4);
  }
  if (h < 0) h += 360;
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

/** Classify an average RGB color into a cube face color. */
export function classifyColor(r: number, g: number, b: number): Face {
  const { h, s, v } = rgbToHsv(r, g, b);

  // White: bright and washed out.
  if (s < 0.28 && v > 0.45) return "U";

  // Chromatic colors by hue band.
  if (h < 14 || h >= 335) return "R"; // red
  if (h < 42) return "L"; // orange
  if (h < 80) return "D"; // yellow
  if (h < 170) return "F"; // green
  if (h < 270) return "B"; // blue
  return "R"; // magenta-ish hues read as red
}

export interface GridSample {
  /** Classified face color for each of the 9 cells, row-major. */
  colors: Face[];
  /** Average RGB per cell (for the live preview swatches). */
  rgb: [number, number, number][];
}

/**
 * Sample a 3×3 grid from the center square of a video frame already drawn
 * onto `ctx`. `region` is the square (in canvas pixels) covered by the
 * scanning overlay.
 */
export function sampleGrid(
  ctx: CanvasRenderingContext2D,
  region: { x: number; y: number; size: number },
): GridSample {
  const colors: Face[] = [];
  const rgb: [number, number, number][] = [];
  const cell = region.size / 3;
  // Sample only the middle of each cell to avoid sticker borders.
  const patch = Math.max(4, Math.floor(cell * 0.4));

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const cx = region.x + col * cell + cell / 2;
      const cy = region.y + row * cell + cell / 2;
      const data = ctx.getImageData(
        Math.round(cx - patch / 2),
        Math.round(cy - patch / 2),
        patch,
        patch,
      ).data;
      let r = 0, g = 0, b = 0;
      const n = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
      }
      r /= n; g /= n; b /= n;
      rgb.push([Math.round(r), Math.round(g), Math.round(b)]);
      colors.push(classifyColor(r, g, b));
    }
  }
  return { colors, rgb };
}

/** True when two 9-cell samples classify identically. */
export function sameSample(a: Face[], b: Face[]): boolean {
  return a.length === b.length && a.every((c, i) => c === b[i]);
}
