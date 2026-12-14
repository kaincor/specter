"use client";

import { useEffect, useRef } from "react";
import { DEFAULT_PALETTE, hexToRgb, type Rgb } from "./palettes";

export type GlowMode = "idle" | "listening" | "speaking" | "thinking";

export type VoiceGlowProps = {
  /** Returns the current loudness, 0 to 1. Read once per frame, so it can come straight from a ref. */
  level?: () => number;
  mode?: GlowMode;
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
  palette = DEFAULT_PALETTE,
  lean = 0,
  sensitivity = 1,
  reach = 0.9,
  threshold = 0.04,
  className,
}: VoiceGlowProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef({ level, mode, palette, lean, sensitivity, reach, threshold });

  useEffect(() => {
    propsRef.current = { level, mode, palette, lean, sensitivity, reach, threshold };
  }, [level, mode, palette, lean, sensitivity, reach, threshold]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      // Soft gradients don't need full retina resolution
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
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

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      paint(ctx, width, height, f, true);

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
