export type Rgb = [number, number, number];

export const PALETTES = {
  /** Cool blues and violets */
  counsel: ["#3d3dff", "#6a4bff", "#2f8bff", "#38d9ff", "#2f8bff", "#6a4bff", "#3d3dff"],
  /** Warm ambers and corals */
  you: ["#ff6a3d", "#ff4f6d", "#ffa347", "#ffd27a", "#ffa347", "#ff4f6d", "#ff6a3d"],
  /** Everything at once, for idle and marketing moments */
  spectrum: ["#ff4f6d", "#ff9a3d", "#6a4bff", "#38d9ff", "#3d6bff", "#c04bff", "#ff4f9a"],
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
