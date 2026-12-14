export type Rgb = [number, number, number];

export const PALETTES = {
  /** Cool blues and violets */
  counsel: ["#3d3dff", "#6a4bff", "#2f8bff", "#38d9ff", "#2f8bff", "#6a4bff", "#3d3dff"],
  /** Warm ambers and corals */
  you: ["#ff6a3d", "#ff4f6d", "#ffa347", "#ffd27a", "#ffa347", "#ff4f6d", "#ff6a3d"],
  /** A soft spectrum across the width, warm at the edges */
  spectrum: ["#e8894f", "#7fd197", "#64a0ff", "#8c80ff", "#b47dff", "#e872c4", "#ff8a4d"],
} as const;

export const DEFAULT_PALETTE: readonly string[] = PALETTES.spectrum;

const cache = new Map<string, Rgb>();

export function hexToRgb(hex: string): Rgb {
  const hit = cache.get(hex);
  if (hit) return hit;
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.replace(/./g, (ch) => ch + ch);
  const n = parseInt(h, 16);
  const rgb: Rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  cache.set(hex, rgb);
  return rgb;
}
