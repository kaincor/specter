export type Rgb = [number, number, number];

export const PALETTES = {
  /** Cool blues and violets */
  counsel: ["#3d3dff", "#6a4bff", "#2f8bff", "#38d9ff", "#2f8bff", "#6a4bff", "#3d3dff"],
  /** Warm ambers and corals */
  you: ["#ff6a3d", "#ff4f6d", "#ffa347", "#ffd27a", "#ffa347", "#ff4f6d", "#ff6a3d"],
  /** A full rainbow across the width, warm at the edges */
  spectrum: ["#ff7a2f", "#ffc93c", "#3ddc84", "#4aa8ff", "#7b5cff", "#d14bff", "#ff4f6d"],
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
