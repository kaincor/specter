"use client";

import { useEffect, useRef } from "react";
import { DEFAULT_PALETTE, hexToRgb, type Rgb } from "./palettes";

export type GlowMode = "idle" | "listening" | "speaking" | "thinking";
export type GlowLook = "glow" | "dither";

export type VoiceGlowProps = {
  /** Returns the current loudness, 0 to 1. Read once per frame, so it can come straight from a ref. */
  level?: () => number;
  mode?: GlowMode;
  /** "glow" is soft light; "dither" renders the same light as a grid of square pixels. */
  look?: GlowLook;
  /** Size of one dither cell in CSS pixels. */
  cell?: number;
  /** Seven hex colours, left to right. Shorter lists repeat. Changes crossfade. */
  palette?: readonly string[];
  /** Where the voice is coming from, -1 (left) to 1 (right). The glow leans and swells toward it. */
  lean?: number;
  /** Multiplies the incoming level before smoothing. */
  sensitivity?: number;
  /** Tallest the glow gets, as a fraction of the canvas height. */
  reach?: number;
  /** Levels below this are treated as silence (a noise gate). */
  threshold?: number;
  /** Half-width of the dither beam at rest, as a fraction of the width. It narrows as it gets louder. */
  spread?: number;
  className?: string;
};

const BANDS = 7;

// Resting height per mode, as a fraction of reach
const BASE: Record<GlowMode, number> = {
  idle: 0.05,
  listening: 0.1,
  speaking: 0.1,
  thinking: 0.14,
};

// 4×4 ordered-dither thresholds
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
// Smooth 1D value noise, 0–1
const noise1 = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(i) * (1 - u) + hash(i + 1) * u;
};
const bell = (d: number, width: number) => Math.exp(-(d * d) / (2 * width * width));

type Frame = {
  t: number;
  still: boolean;
  level: number;
  base: number;
  lean: number;
  sweep: number;
  reach: number;
  colors: Rgb[];
  /** Advances faster when it's loud, so the shape churns with the voice */
  churn: number;
  /** Short bursts set off by sudden rises in level */
  bursts: { u: number; amp: number }[];
};

export function VoiceGlow({
  level,
  mode = "idle",
  look = "glow",
  cell = 4,
  palette = DEFAULT_PALETTE,
  lean = 0,
  sensitivity = 1,
  reach = 0.9,
  threshold = 0.04,
  spread = 0.36,
  className,
}: VoiceGlowProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef({ level, mode, look, cell, palette, lean, sensitivity, reach, threshold, spread });

  useEffect(() => {
    propsRef.current = { level, mode, look, cell, palette, lean, sensitivity, reach, threshold, spread };
  }, [level, mode, look, cell, palette, lean, sensitivity, reach, threshold, spread]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let width = 0;
    let height = 0;
    let dpr = 1;
    let sizedFor: GlowLook | null = null;
    let output: ImageData | null = null;
    let pixels: Uint32Array | null = null;

    const resize = () => {
      const { look: currentLook } = propsRef.current;
      // Soft gradients don't need full retina resolution; crisp dither pixels do
      dpr = Math.min(window.devicePixelRatio || 1, currentLook === "dither" ? 2 : 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      output = null;
      pixels = null;
      sizedFor = currentLook;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const colorAt = (i: number) => {
      const list = propsRef.current.palette;
      return hexToRgb(list[i % list.length] ?? DEFAULT_PALETTE[i % DEFAULT_PALETTE.length]);
    };

    const f: Frame = {
      t: 0,
      still: false,
      level: 0,
      base: BASE[propsRef.current.mode],
      lean: propsRef.current.lean,
      sweep: 0,
      reach: propsRef.current.reach,
      colors: Array.from({ length: BANDS }, (_, i) => [...colorAt(i)] as Rgb),
      churn: 0,
      bursts: [],
    };
    let prevRaw = 0;
    let lastNow = performance.now();

    const start = performance.now();
    let raf = 0;

    const frame = (now: number) => {
      const p = propsRef.current;
      if (p.look !== sizedFor) resize();

      f.t = (now - start) / 1000;
      f.still = reducedMotion.matches;
      f.reach = p.reach;

      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      // Gate out room noise, then rescale what's left back to 0–1
      const input = clamp01((p.level?.() ?? 0) * p.sensitivity);
      const raw = input <= p.threshold ? 0 : (input - p.threshold) / (1 - p.threshold);
      // Fast attack, quick-ish release, so syllables punch and pauses fall away
      f.level += (raw - f.level) * (raw > f.level ? 0.45 : 0.14);
      f.churn += dt * (0.6 + f.level * 9);

      // A sharp rise sets off a burst somewhere near the voice
      if (!f.still && raw - prevRaw > 0.08 && f.bursts.length < 6) {
        const focus = 0.5 + f.lean * 0.32;
        f.bursts.push({ u: clamp01(focus + (hash(now) - 0.5) * 0.7), amp: Math.min(1, raw * 1.2) });
      }
      prevRaw = raw;
      for (const b of f.bursts) b.amp *= 0.9;
      f.bursts = f.bursts.filter((b) => b.amp > 0.03);
      f.base += (BASE[p.mode] - f.base) * 0.04;
      f.lean += (p.lean - f.lean) * 0.045;
      f.sweep += ((p.mode === "thinking" ? 1 : 0) - f.sweep) * 0.05;

      for (let i = 0; i < BANDS; i++) {
        const target = colorAt(i);
        const c = f.colors[i];
        c[0] += (target[0] - c[0]) * 0.06;
        c[1] += (target[1] - c[1]) * 0.06;
        c[2] += (target[2] - c[2]) * 0.06;
      }

      if (p.look === "dither") {
        const cellPx = Math.max(2, Math.round(p.cell * dpr));
        if (!output || !pixels) {
          output = ctx.createImageData(canvas.width, canvas.height);
          pixels = new Uint32Array(output.data.buffer);
        }
        beamInto(pixels, canvas.width, canvas.height, cellPx, f, p.spread);
        ctx.putImageData(output, 0, 0);
      } else {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        paint(ctx, width, height, f, true);
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className={className} />;
}

/** Draws the light: seven soft bands rising from the bottom edge, in CSS pixel coordinates. */
function paint(ctx: CanvasRenderingContext2D, width: number, height: number, f: Frame, edge: boolean) {
  ctx.globalCompositeOperation = "lighter";

  const reachPx = height * f.reach;
  const focus = 0.5 + f.lean * 0.32;
  const sweepAt = 0.5 + 0.4 * Math.sin(f.t * 1.7);
  const intensity = Math.min(1, f.level * 1.4 + f.sweep * 0.35);

  for (let i = 0; i < BANDS; i++) {
    const u = (i + 0.5) / BANDS;
    const x = width * (u * 1.16 - 0.08) + f.lean * width * 0.12;

    // Each band drifts on its own pair of slow sines so the edge never looks mechanical
    const drift = f.still
      ? 0.6
      : 0.5 + 0.5 * Math.sin(f.t * (0.9 + i * 0.17) + i * 2.1) * Math.cos(f.t * (0.37 + i * 0.05) + i);

    // Bands nearest the voice respond most, and each churns on its own when loud
    const weight = bell(u - focus, 0.26);
    const churn = f.still ? 0.5 : noise1(f.churn * (1.3 + i * 0.21) + i * 19.7);
    let h = f.base + f.level * (0.25 + 0.4 * drift + 0.75 * churn) * (0.3 + 0.7 * weight);

    for (const b of f.bursts) h += b.amp * 0.55 * bell(u - b.u, 0.09);

    // Thinking: a crest travels side to side while the reply is worked out
    if (f.sweep > 0.01 && !f.still) h += f.sweep * 0.34 * bell(u - sweepAt, 0.11);

    const ry = Math.max(4, reachPx * h);
    const rx = (width / BANDS) * 1.5;
    drawBand(ctx, x, height, rx, ry, f.colors[i], 0.5 + 0.35 * intensity);
  }

  if (!edge) return;

  // A thin bright edge along the bottom, like light catching the rim of the screen
  const c = f.colors;
  const g = ctx.createLinearGradient(0, 0, width, 0);
  const a = 0.18 + intensity * 0.55;
  g.addColorStop(0, rgba(c[0], 0));
  g.addColorStop(clamp01(focus - 0.25), rgba(c[2], a * 0.6));
  g.addColorStop(clamp01(focus), rgba(c[3], a));
  g.addColorStop(clamp01(focus + 0.25), rgba(c[4], a * 0.6));
  g.addColorStop(1, rgba(c[6], 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, height - 1.5, width, 1.5);
}

/**
 * The dither look: one beam of square pixels centred on the voice.
 * At rest it's a dotted line along the bottom edge. As the level rises it swells into a
 * raised-cosine dome that grows taller and more peaked the louder it gets, with a
 * travelling ripple and ragged columns along its crest. Pixels are dense at the base and
 * stipple out toward the top; the hue runs across the width, whitens at the core and
 * shifts toward the last palette colour near the crest. While thinking, the light gathers
 * into a narrow beam that travels side to side.
 */
function beamInto(out: Uint32Array, outW: number, outH: number, cellPx: number, f: Frame, spreadSetting: number) {
  out.fill(0);
  const gap = Math.max(1, Math.round(cellPx * 0.25));
  const dot = cellPx - gap;
  const cols = Math.ceil(outW / cellPx);
  const rows = Math.ceil(outH / cellPx);
  const maxRows = rows * f.reach;

  const level = f.level;
  const voice = 1 - f.sweep * 0.85;
  const centre = 0.5 + f.lean * 0.3;
  const spread = spreadSetting * (1.2 - 0.45 * level);
  const beamAt = 0.5 + 0.42 * Math.sin(f.t * 1.6);
  const crest = f.colors[f.colors.length - 1];

  for (let cx = 0; cx < cols; cx++) {
    const u = (cx + 0.5) / cols;
    const d = (u - centre) / spread;
    const dome = Math.abs(d) < 1 ? 0.5 + 0.5 * Math.cos(Math.PI * d) : 0;
    const ripple = f.still ? 0.5 : 0.5 + 0.5 * Math.sin(u * 19 - f.t * 2.4);
    const ragged = f.still ? 0.5 : noise1(f.churn * 1.7 + cx * 0.45);

    let h = level * voice * (dome * (0.72 + 0.4 * ragged) + 0.1 * ripple * (0.4 + 0.6 * dome));
    for (const b of f.bursts) h += b.amp * 0.4 * voice * bell(u - b.u, 0.06);
    if (f.sweep > 0.01) {
      const bd = (u - beamAt) / 0.14;
      if (Math.abs(bd) < 1) h += f.sweep * (0.32 + 0.1 * ragged) * (0.5 + 0.5 * Math.cos(Math.PI * bd));
    }

    const colRows = h * maxRows;
    const lobe = lobeColor(f.colors, u);
    const core = bell(u - centre, spread * 0.35) * level * voice;
    // The bottom line is always there: dotted when quiet, solid under the beam
    const lineDensity = 0.35 + 0.65 * Math.min(1, colRows / 3 + level * 0.5);
    const top = Math.min(rows, Math.max(1, Math.ceil(colRows)));

    for (let cy = 0; cy < top; cy++) {
      const frac = colRows > 0 ? cy / colRows : 1;
      const density = cy === 0 ? lineDensity : Math.pow(Math.max(0, 1 - frac), 0.6);
      if (density <= BAYER[(cy & 3) * 4 + (cx & 3)]) continue;

      const white = core * (1 - frac) * 0.65;
      const toCrest = frac > 0.55 ? Math.min(1, (frac - 0.55) / 0.45) * 0.5 : 0;
      const shade = 0.6 + 0.4 * density;
      const r = ((lobe[0] * (1 - toCrest) + crest[0] * toCrest) * (1 - white) + 255 * white) * shade;
      const g = ((lobe[1] * (1 - toCrest) + crest[1] * toCrest) * (1 - white) + 255 * white) * shade;
      const b = ((lobe[2] * (1 - toCrest) + crest[2] * toCrest) * (1 - white) + 255 * white) * shade;
      const color = ((255 << 24) | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)) >>> 0;

      // Squares sit on the bottom edge and stack upward
      const x0 = cx * cellPx;
      const x1 = Math.min(outW, x0 + dot);
      const y1 = outH - cy * cellPx;
      const y0 = Math.max(0, y1 - dot);
      for (let y = y0; y < y1; y++) out.fill(color, y * outW + x0, y * outW + x1);
    }
  }
}

/** The palette read as a smooth gradient across the width, 0–1. */
function lobeColor(colors: Rgb[], u: number): Rgb {
  const x = u * (colors.length - 1);
  const i = Math.min(colors.length - 2, Math.floor(x));
  const t = x - i;
  const a = colors[i];
  const b = colors[i + 1];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function drawBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  c: Rgb,
  alpha: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, rgba(c, alpha));
  g.addColorStop(0.4, rgba(c, alpha * 0.42));
  g.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 1);
  ctx.restore();
}

function rgba(c: Rgb, a: number) {
  return `rgba(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}, ${a})`;
}
