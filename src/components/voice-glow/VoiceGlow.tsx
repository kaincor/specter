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
  spread = 0.42,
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
    let layers: DitherLayers | null = null;

    const resize = () => {
      const { look: currentLook } = propsRef.current;
      // Soft gradients don't need full retina resolution; crisp dither pixels do
      dpr = Math.min(window.devicePixelRatio || 1, currentLook === "dither" ? 2 : 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      layers = null;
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
        if (!layers || layers.cellPx !== cellPx) layers = makeLayers(canvas.width, canvas.height, cellPx);
        if (layers) drawBeam(ctx, layers, f, p.spread);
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

/** Offscreen buffers for the dither look, rebuilt whenever the canvas or cell size changes. */
type DitherLayers = {
  cellPx: number;
  cols: number;
  rows: number;
  /** Square pixels at full resolution */
  dots: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; image: ImageData; data: Uint32Array };
  /** The haze behind them, a few cells per pixel, smoothed when it's scaled up */
  haze: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; image: ImageData; data: Uint32Array };
  heights: Float32Array;
};

/** Haze pixels are this many cells across, so scaling them up blurs them for free. */
const HAZE_CELLS = 3;

function makeLayers(width: number, height: number, cellPx: number): DitherLayers | null {
  const cols = Math.ceil(width / cellPx);
  const rows = Math.ceil(height / cellPx);
  const buffer = (w: number, h: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const image = ctx.createImageData(w, h);
    return { canvas, ctx, image, data: new Uint32Array(image.data.buffer) };
  };
  const dots = buffer(width, height);
  const haze = buffer(Math.ceil(cols / HAZE_CELLS), Math.ceil(rows / HAZE_CELLS));
  if (!dots || !haze) return null;
  return { cellPx, cols, rows, dots, haze, heights: new Float32Array(cols) };
}

/** Packs a colour into the little-endian RGBA layout ImageData uses. */
const pack = (r: number, g: number, b: number, a: number) =>
  (((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;

/**
 * The dither look: a dome of light rising from the bottom edge, centred on the voice.
 *
 * At rest it's a dotted line along the bottom. As the level rises it swells into a
 * raised-cosine dome that grows taller and more peaked the louder it gets, with a
 * travelling ripple and ragged columns along its crest. It's drawn in two layers:
 * a soft coloured haze in the same shape, and square pixels over it that are bright and
 * dense at the base, stipple out toward the crest and throw the odd spark above it.
 * The hue runs across the width and whitens at the core. While thinking, the light
 * gathers into a narrow beam that travels side to side.
 */
function drawBeam(ctx: CanvasRenderingContext2D, L: DitherLayers, f: Frame, spreadSetting: number) {
  const { cellPx, cols, rows, heights } = L;
  const W = L.dots.canvas.width;
  const H = L.dots.canvas.height;
  const maxRows = rows * f.reach;

  // Ease the level out so ordinary speech already lifts the dome well up the box
  const level = 1 - (1 - f.level) * (1 - f.level);
  const voice = 1 - f.sweep * 0.85;
  const centre = 0.5 + f.lean * 0.3;
  const spread = spreadSetting * (1.15 - 0.3 * level);
  const beamAt = 0.5 + 0.42 * Math.sin(f.t * 1.6);
  const tick = Math.floor(f.t * 9);

  // Column heights, in rows
  for (let cx = 0; cx < cols; cx++) {
    const u = (cx + 0.5) / cols;
    const d = (u - centre) / spread;
    const dome = Math.abs(d) < 1 ? 0.5 + 0.5 * Math.cos(Math.PI * d) : 0;
    const ripple = f.still ? 0.5 : 0.5 + 0.5 * Math.sin(u * 17 - f.t * 2.4);
    const ragged = f.still ? 0.5 : noise1(f.churn * 1.7 + cx * 0.45);

    let h = level * voice * (dome * (0.74 + 0.38 * ragged) + 0.12 * ripple * (0.35 + 0.65 * dome));
    for (const b of f.bursts) h += b.amp * 0.4 * voice * bell(u - b.u, 0.06);
    if (f.sweep > 0.01) {
      const bd = (u - beamAt) / 0.14;
      if (Math.abs(bd) < 1) h += f.sweep * (0.34 + 0.1 * ragged) * (0.5 + 0.5 * Math.cos(Math.PI * bd));
    }
    heights[cx] = h * maxRows;
  }

  // Haze: the same dome, softer and a little taller
  {
    const { data, image, ctx: hctx, canvas } = L.haze;
    const hw = canvas.width;
    const hh = canvas.height;
    data.fill(0);
    const glow = 0.35 + 0.65 * Math.min(1, level * 1.3 + f.sweep * 0.4);
    for (let hx = 0; hx < hw; hx++) {
      const cx = Math.min(cols - 1, hx * HAZE_CELLS + 1);
      const u = (cx + 0.5) / cols;
      const top = (heights[cx] * 1.4 + 2) / HAZE_CELLS;
      const c = lobeColor(f.colors, u);
      for (let hy = 0; hy < hh; hy++) {
        const v = 1 - hy / top;
        if (v <= 0) break;
        const a = Math.min(255, Math.pow(v, 1.6) * glow * 150);
        data[(hh - 1 - hy) * hw + hx] = pack(c[0], c[1], c[2], a);
      }
    }
    hctx.putImageData(image, 0, 0);
  }

  // Pixels
  {
    const { data, image, ctx: dctx } = L.dots;
    data.fill(0);
    const gap = Math.max(1, Math.round(cellPx * 0.22));
    const dot = cellPx - gap;
    for (let cx = 0; cx < cols; cx++) {
      const u = (cx + 0.5) / cols;
      const colRows = heights[cx];
      const lobe = lobeColor(f.colors, u);
      const core = bell(u - centre, spread * 0.3) * level * voice;
      // The bottom line is always there: dotted when quiet, solid under the dome
      const lineDensity = 0.4 + 0.6 * Math.min(1, colRows / 3 + level * 0.5);
      // Sparks can fly a little above the crest
      const top = Math.min(rows, Math.max(1, Math.ceil(colRows * 1.35 + (level > 0.05 ? 2 : 0))));

      for (let cy = 0; cy < top; cy++) {
        const frac = colRows > 0 ? cy / colRows : 1;
        const seed = cx * 73.13 + cy * 19.71;
        let energy: number;
        if (cy === 0) {
          if (lineDensity <= BAYER[(cx & 3) * 4 + ((cx >> 2) & 3)]) continue;
          energy = 0.55 + 0.45 * Math.min(1, colRows / 4);
        } else if (frac < 1) {
          const density = Math.pow(1 - frac, 0.6);
          if (density <= BAYER[(cy & 3) * 4 + (cx & 3)]) continue;
          energy = Math.pow(1 - frac, 0.7);
        } else {
          // Above the crest: a sparse, flickering scatter that thins with height
          const over = (frac - 1) / 0.35;
          if (hash(seed + tick * 7.3) > 0.16 * level * (1 - over)) continue;
          energy = 0.25;
        }

        // Each pixel shimmers on its own, so the dome never looks like a flat fill
        const shimmer = f.still ? 0.85 : 0.6 + 0.4 * noise1(f.t * 2.2 + hash(seed) * 40);
        const alpha = Math.min(255, (0.22 + 0.6 * energy) * shimmer * 255);
        const white = core * Math.max(0, 1 - frac) * 0.6;
        const r = lobe[0] * (1 - white) + 255 * white;
        const g = lobe[1] * (1 - white) + 255 * white;
        const b = lobe[2] * (1 - white) + 255 * white;
        const color = pack(r, g, b, alpha);

        // Squares sit on the bottom edge and stack upward
        const x0 = cx * cellPx;
        const x1 = Math.min(W, x0 + dot);
        const y1 = H - cy * cellPx;
        const y0 = Math.max(0, y1 - dot);
        for (let y = y0; y < y1; y++) data.fill(color, y * W + x0, y * W + x1);
      }
    }
    dctx.putImageData(image, 0, 0);
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, W, H);
  // Scale the haze up with smoothing on, anchored to the bottom edge
  const hazeW = L.haze.canvas.width * HAZE_CELLS * cellPx;
  const hazeH = L.haze.canvas.height * HAZE_CELLS * cellPx;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(L.haze.canvas, 0, H - hazeH, hazeW, hazeH);
  // Pixels add their light on top, so they bloom where the haze is brightest
  ctx.globalCompositeOperation = "lighter";
  ctx.drawImage(L.dots.canvas, 0, 0);
  ctx.globalCompositeOperation = "source-over";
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
