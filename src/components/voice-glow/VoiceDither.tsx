"use client";

/*
 * The dither look from Voice Glow (https://libraries.dev/voice), remixed:
 * the same glow sampled on a grid and lit by a 4×4 ordered dither, with the
 * square pixels swapped for a slanted cell (Vector 1, the slant of the
 * Specter mark). Adapted from the voice-glow package by Jakub Antalik.
 *
 * MIT License
 *
 * Copyright (c) 2026 Jakub Antalik
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

import { useEffect, useRef } from "react";
import { hexToRgb } from "./palettes";
import type { GlowMode } from "./VoiceGlow";

export type VoiceDitherProps = {
  /** Returns the current loudness, 0 to 1. Read once per frame. */
  level?: () => number;
  mode?: GlowMode;
  /** Seven colours, centre lobe first, then the pairs outward. */
  palette?: readonly string[];
  /** Where the voice is coming from, -1 (left) to 1 (right). */
  lean?: number;
  /** Multiplies the incoming level. */
  sensitivity?: number;
  /** Cell pitch in CSS pixels. */
  cell?: number;
  className?: string;
};

/** Voice Glow's dark "colorful" palette. */
export const COLORFUL = ["#ff4678", "#3cbeff", "#af46ff", "#3cdc82", "#ff9628", "#5a64ff", "#28c8be"] as const;

// ── The cell: Vector 1 (52×44), a parallelogram leaning right ─────────────
// M0.59 43.5 L8.09 0.5 H50.59 L43.09 43.5 Z, normalised to a unit height.
const VEC_H = 43;
const VEC_SLANT = 7.5 / VEC_H;
const VEC_TOP = 42.5 / VEC_H;
const VEC_W = (42.5 + 7.5) / VEC_H;

/** Adds one Vector 1 cell of height `s`, centred on (x, y). */
function cellPath(p: Path2D, x: number, y: number, s: number) {
  const w = VEC_W * s;
  const l = x - w / 2;
  const t = y - s / 2;
  const b = y + s / 2;
  p.moveTo(l, b);
  p.lineTo(l + VEC_SLANT * s, t);
  p.lineTo(l + VEC_SLANT * s + VEC_TOP * s, t);
  p.lineTo(l + VEC_TOP * s, b);
  p.closePath();
}

// ── Geometry and response, as Voice Glow tunes its dither ────────────────
// px values are for a ~350px-wide host; `sx` stretches them to ours.
const LOBES = [
  { x: 0, w: 74, h: 46, band: 0 },
  { x: -36, w: 54, h: 40, band: 1 },
  { x: 36, w: 54, h: 40, band: 1 },
  { x: -72, w: 48, h: 32, band: 2 },
  { x: 72, w: 48, h: 32, band: 2 },
  { x: -108, w: 42, h: 26, band: 1 },
  { x: 108, w: 42, h: 26, band: 1 },
] as const;
const N = LOBES.length;
const LOBE_SPACING = 0.85;
const SPAN = 36 * N * LOBE_SPACING;

const G = {
  threshold: 0.015,
  attack: 0.325,
  release: 0.86,
  idle: 0.18,
  breathe: 5.2,
  reach: 1.2,
  spread: 1.4,
  flow: 48,
  bend: 58,
  glowWidth: 0.68,
  glowHeight: 1.25,
  bloomHeight: 0.35,
  rangeWidth: 0.75,
  rangeHeight: 0.71,
  softness: 1.06,
  bandStrength: 1.12,
  bandWidth: 2.19,
  bandPosition: 0.44,
  bandCurve: 1.75,
  bandSpread: 0.87,
  bandOffset: -27,
  bandTail: 0.59,
  bandTailPosition: 0.67,
  bandTailCurve: 2.4,
  bandTailOverflow: 15,
  bandAberration: 0.89,
  saturation: 1.2,
  brightness: 1.15,
  hueRange: 24,
  hueDuration: 12,
  halo: 0.38,
  dust: 1.1,
};

const BAND_RGB: Rgb3[] = [
  [1, 1, 1],
  [1, 70 / 255, 80 / 255],
  [80 / 255, 140 / 255, 1],
];
const LEVELS = 6;
const GHOST_ALPHA = 0.16;
const HUE_REACH = 0.62;
const HUE_VIVID = 1.35;
const BAND_PULL = 2.5;
const BAND_GROW = 0.6;
const BAND_GLOW_MIN = 0.12;
const LEAN = 0.5;
const HALO_DOWNSCALE = 4;
const BAND_SAMPLES = 56;

type Rgb3 = [number, number, number];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

function hash(c: number, r: number) {
  let h = Math.imul(c, 0x27d4eb2d) ^ Math.imul(r, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Noise gate, then a soft knee so a shout rounds off. */
function shape(raw: number, th: number) {
  if (raw <= th) return 0;
  const t = (raw - th) / Math.max(0.001, 1 - th);
  return clamp01((1 - Math.exp(-3 * t)) / (1 - Math.exp(-3)));
}

/** One-pole follower: quick up, slow down. */
function follow(prev: number, target: number, dt: number, attack: number, release: number) {
  const tau = target > prev ? attack : release;
  return prev + (target - prev) * (1 - Math.exp(-dt / Math.max(0.001, tau)));
}

const wrapX = (x: number, span: number) => ((((x + span / 2) % span) + span) % span) - span / 2;
const edgeEnvelope = (x: number, span: number) => {
  const t = x / (span / 2 + 4);
  return Math.max(0, 1 - t * t);
};

function bell(t: number, p: number, sigma: number) {
  const s = Math.max(0.05, sigma);
  const v = Math.exp(-Math.pow(Math.abs(t) / s, p));
  const tail = Math.exp(-Math.pow(1 / s, p));
  return Math.max(0, (v - tail) / (1 - tail));
}

function tailLift(dist: number, edge: number, lift: number, position: number, curve: number) {
  if (lift <= 0 || edge <= 0) return 0;
  const start = edge * Math.max(0, Math.min(0.98, position));
  if (dist <= start) return 0;
  const u = Math.min(1, (dist - start) / Math.max(1, edge - start));
  return lift * Math.pow(u, Math.max(0.5, curve));
}

// Colour: the glow's filter chain (hue-rotate, brightness, saturate)
function hueMatrix(deg: number) {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
    0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283,
    0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072,
  ];
}
function saturateMatrix(s: number) {
  return [
    0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s,
  ];
}
function apply(m: number[], r: number, g: number, b: number, out: Float32Array, at: number) {
  out[at] = clamp01(m[0] * r + m[1] * g + m[2] * b);
  out[at + 1] = clamp01(m[3] * r + m[4] * g + m[5] * b);
  out[at + 2] = clamp01(m[6] * r + m[7] * g + m[8] * b);
}
function filtered(hue: number, rgb: readonly number[], out: Float32Array, at: number) {
  const tmp = new Float32Array(3);
  apply(hueMatrix(hue), rgb[0], rgb[1], rgb[2], tmp, 0);
  const b = G.brightness;
  apply(saturateMatrix(G.saturation), Math.min(1, tmp[0] * b), Math.min(1, tmp[1] * b), Math.min(1, tmp[2] * b), out, at);
}

/** Resting presence per mode, folded under the voice. */
const MODE_FLOOR: Record<GlowMode, number> = { idle: 0, listening: 0.08, speaking: 0.08, thinking: 0 };

export function VoiceDither({
  level,
  mode = "idle",
  palette = COLORFUL,
  lean = 0,
  sensitivity = 1,
  cell = 5,
  className,
}: VoiceDitherProps) {
  const haloRef = useRef<HTMLCanvasElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef({ level, mode, palette, lean, sensitivity, cell });

  useEffect(() => {
    propsRef.current = { level, mode, palette, lean, sensitivity, cell };
  }, [level, mode, palette, lean, sensitivity, cell]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const haloCanvas = haloRef.current;
    const ctx = canvas?.getContext("2d");
    const hctx = haloCanvas?.getContext("2d");
    if (!canvas || !haloCanvas || !ctx || !hctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Envelope state
    let t = 0;
    let lvl = 0;
    const bands = [0, 0, 0];
    let phase = 0;
    let gather = 0;
    let travel = 0;
    let leanNow = 0;
    let floor = 0;
    let travelX = NaN;
    let travelV = 0;

    // Per-frame scratch
    const lobeX = new Float32Array(N);
    const lobeL = new Float32Array(N);
    const lobeIrx = new Float32Array(N);
    const lobeIry = new Float32Array(N);
    const hues = new Float32Array(N);
    const lobeRgb = new Float32Array(N * 3);
    const bandRgb = new Float32Array(9);
    const bandPull = new Float32Array(3);
    const mix = new Float32Array(3);
    let bandYs = new Float32Array(BAND_SAMPLES + 1);
    let bandX0 = 0;
    let bandStep = 1;
    let bandAlpha = 0;
    let bandSigma = 1;
    let bandDy = 0;
    let bandV = 0;
    let leanCx = 0;
    let leanDir = 0;
    let leanW = 0;
    let leanTail = 1;

    // Processing's dust: what the travelling beam leaves behind it
    let dust = new Float32Array(0);
    let dustC = new Int32Array(0);
    let dustCols = 0;
    let dustAny = false;

    const lobeField = (x: number, y: number, ch: number, fade: number) => {
      let dark = 1;
      for (let i = 0; i < N; i++) {
        const dx = (x - lobeX[i]) * lobeIrx[i];
        const dy = (y - ch) * lobeIry[i];
        const d2 = dx * dx + dy * dy;
        const d = Math.sqrt(d2) / fade;
        const v = d < 1 ? 1 - d : 0;
        hues[i] = lobeL[i] > 0.01 ? Math.exp(-d2 / (HUE_REACH * HUE_REACH)) * Math.min(1, lobeL[i]) : 0;
        dark *= 1 - v * 0.92;
      }
      return 1 - dark;
    };

    const sampleBand = (x: number, y: number) => {
      bandV = 0;
      bandPull[0] = bandPull[1] = bandPull[2] = 0;
      if (bandAlpha <= 0.004) return;
      const u = (x - bandX0) / bandStep;
      if (u < 0 || u > BAND_SAMPLES) return;
      const k = Math.min(BAND_SAMPLES - 1, Math.floor(u));
      const ly = bandYs[k] + (bandYs[k + 1] - bandYs[k]) * (u - k);
      const tt = u / BAND_SAMPLES;
      const a = bandAlpha * Math.min(1, Math.min(tt, 1 - tt) / 0.015);
      if (a <= 0.004) return;
      const s2 = 1 / (bandSigma * bandSigma);
      const dc = y - ly;
      const da = y - (ly - bandDy);
      const db = y - (ly + bandDy);
      const core = Math.exp(-dc * dc * s2);
      const above = Math.exp(-da * da * s2) * 0.6;
      const below = Math.exp(-db * db * s2) * 0.6;
      bandPull[0] = core * a;
      bandPull[1] = above * a;
      bandPull[2] = below * a;
      bandV = Math.min(1, Math.max(core, above, below) * a);
    };

    const sample = (x: number, y: number, ch: number, fade: number, beamX: number, mrx: number, mry: number) => {
      // While thinking, the beam is a comet: heaviest at its leading edge
      let xs = x;
      let taper = 1;
      if (leanDir !== 0) {
        const a = Math.abs(leanDir) * LEAN;
        const front = leanCx + leanDir * leanW * 0.85;
        const u = (x - front) * leanDir;
        let cx: number;
        let ct: number;
        if (u > 0) {
          cx = leanCx + leanDir * u * 4;
          ct = 1;
        } else {
          cx = leanCx;
          ct = Math.pow(Math.max(0, 1 + u / leanTail), 1.35);
        }
        xs = x + (cx - x) * a;
        taper = 1 + (ct - 1) * a;
      }
      sampleBand(xs, y);
      if (taper < 1) {
        bandV *= taper;
        bandPull[0] *= taper;
        bandPull[1] *= taper;
        bandPull[2] *= taper;
      }
      const mx = (xs - beamX) / mrx;
      const my = (y - ch) / mry;
      const md = Math.sqrt(mx * mx + my * my);
      if (md >= 1) return 0;
      const mask = md < 0.45 ? 1 - (0.5 * md) / 0.45 : 0.5 * (1 - (md - 0.45) / 0.55);
      return lobeField(xs, y, ch, fade) * mask * taper;
    };

    /** The colours at the last sampled point, mixed by each lobe's light. */
    const blend = () => {
      let sw = 0;
      let r = 0;
      let g = 0;
      let b = 0;
      for (let i = 0; i < N; i++) {
        const k = hues[i];
        sw += k;
        r += lobeRgb[i * 3] * k;
        g += lobeRgb[i * 3 + 1] * k;
        b += lobeRgb[i * 3 + 2] * k;
      }
      for (let j = 0; j < 3; j++) {
        const k = bandPull[j] * BAND_PULL;
        if (k <= 0) continue;
        sw += k;
        r += bandRgb[j * 3] * k;
        g += bandRgb[j * 3 + 1] * k;
        b += bandRgb[j * 3 + 2] * k;
      }
      if (sw <= 1e-6) return false;
      r /= sw;
      g /= sw;
      b /= sw;
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      mix[0] = clamp01(l + (r - l) * HUE_VIVID);
      mix[1] = clamp01(l + (g - l) * HUE_VIVID);
      mix[2] = clamp01(l + (b - l) * HUE_VIVID);
      return true;
    };

    const q = LEVELS - 1;
    const style = (key: number) => {
      const c = (u: number) => Math.round((u / q) * 255);
      return `rgb(${c(Math.floor(key / (LEVELS * LEVELS)))},${c(Math.floor(key / LEVELS) % LEVELS)},${c(key % LEVELS)})`;
    };

    let last = performance.now();
    let raf = 0;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const p = propsRef.current;
      const still = reduced.matches;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;

      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (!cw || !ch) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const pw = Math.round(cw * dpr);
      const ph = Math.round(ch * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      // Lobes are authored for a ~350px host; stretch them across ours
      const sx = Math.max(1, Math.min(2.4, cw / 350));
      // ...and its ~104px height to ours, a little taller since this card has room
      const sy = Math.max(0.6, Math.min(2.4, (ch / 104) * 1.35));

      // ── Level, bands, breath ─────────────────────────────────────────
      const raw = clamp01((p.level?.() ?? 0) * p.sensitivity);
      lvl = follow(lvl, shape(raw, G.threshold), dt, G.attack, G.release);
      // No spectrum here, so the bands get slow out-of-phase wobbles of the level
      const rb = [raw, raw * (0.72 + 0.28 * Math.sin(t * 9.1)), raw * (0.6 + 0.4 * Math.sin(t * 13.7 + 2))];
      for (let b = 0; b < 3; b++) bands[b] = follow(bands[b], shape(rb[b], G.threshold * 0.6), dt, G.attack, G.release * 1.15);

      // Thinking gathers the lobes into one beam that travels side to side
      const thinking = p.mode === "thinking" && !still;
      gather = follow(gather, thinking ? 1 : 0, dt, 0.35, 0.5);
      if (gather > 0.001) travel += dt;
      const offset = gather > 0.001 ? Math.sin(travel * 1.6) * 0.75 : 0;
      leanNow = follow(leanNow, still ? 0 : p.lean, dt, 0.5, 0.5);
      floor = follow(floor, MODE_FLOOR[p.mode], dt, 0.4, 0.8);

      const breathe = still ? 0.5 : 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / G.breathe);
      const voiced = Math.max(lvl, floor) + (1 - Math.max(lvl, floor)) * G.idle * breathe;
      const heldT = clamp01((gather - 0.25) / 0.75);
      const eff = Math.max(voiced, 0.55 * heldT * heldT * (3 - 2 * heldT));
      const glow = 0.15 + 0.85 * eff;
      const h = 0.5 + G.reach * eff;
      const w = 0.85 + G.spread * eff;
      const lift = G.bend * sy * eff;
      const morph = gather;
      const gatherK = 1 - morph * 0.6;
      const maskWidth = 1 - morph * 0.45;
      if (!still) phase = (((phase + G.flow * eff * dt) % SPAN) + SPAN) % SPAN;

      const cx = (offset + leanNow * 0.35) * (SPAN / 2) * sx;
      const beamX = cw / 2 + cx * w;
      for (let i = 0; i < N; i++) {
        const lobe = LOBES[i];
        const x = wrapX(lobe.x * LOBE_SPACING + phase, SPAN);
        lobeX[i] = cw / 2 + (cx + x * gatherK * sx) * w;
        lobeL[i] = (0.6 + 0.7 * bands[lobe.band]) * edgeEnvelope(x, SPAN);
      }

      // ── Colours, with a slow hue drift ───────────────────────────────
      const hue = still ? 0 : -G.hueRange + G.hueRange * (1 - Math.cos((2 * Math.PI * t) / G.hueDuration));
      for (let i = 0; i < N; i++) {
        const c = hexToRgb(p.palette[i % p.palette.length] ?? COLORFUL[i]);
        filtered(hue, [c[0] / 255, c[1] / 255, c[2] / 255], lobeRgb, i * 3);
      }
      for (let j = 0; j < 3; j++) filtered(hue, BAND_RGB[j], bandRgb, j * 3);

      // ── Geometry for the sampler ─────────────────────────────────────
      const sw = G.glowWidth * 1.15;
      const sh = G.glowHeight * 1.5 * G.bloomHeight;
      for (let i = 0; i < N; i++) {
        lobeIrx[i] = 1 / Math.max(1, Math.round(LOBES[i].w * sw * sx) * w);
        lobeIry[i] = 1 / Math.max(1, Math.round(LOBES[i].h * sh * sy) * h * Math.max(0.02, lobeL[i]));
      }
      const fade = Math.max(40, Math.min(95, 70 * G.softness)) / 100;
      const mrx = Math.max(1, 170 * G.rangeWidth * sx * w * maskWidth);
      const mry = Math.max(1, 64 * G.rangeHeight * sy * h + lift);
      const presence = Math.min(1, glow * 1.15);

      // ── The band: a bright line riding the top of the glow ───────────
      bandAlpha = Math.min(1, 0.6 * G.bandStrength * (lift / (G.bend * sy))) * 0.85;
      if (bandAlpha > 0.004) {
        const half = 170 * G.rangeWidth * sx * w * maskWidth;
        const apex = Math.min(ch * 0.82, (64 * G.rangeHeight * sy * h + lift) * G.bandPosition);
        const base = ch - G.bandOffset * sy;
        const tt = Math.min(1, morph * 4);
        const tail = G.bandTail * (1 - tt * tt * (3 - 2 * tt));
        const over = tail > 0.001 ? G.bandTailOverflow : 0;
        const x0 = tail > 0.001 ? -over : beamX - half;
        const x1 = tail > 0.001 ? cw + over : beamX + half;
        if (bandYs.length < BAND_SAMPLES + 1) bandYs = new Float32Array(BAND_SAMPLES + 1);
        for (let i = 0; i <= BAND_SAMPLES; i++) {
          const x = x0 + ((x1 - x0) * i) / BAND_SAMPLES;
          const u = Math.max(-1, Math.min(1, (x - beamX) / Math.max(1, half)));
          const edge = (x < beamX ? beamX : cw - beamX) + over;
          const y = bell(u, G.bandCurve, G.bandSpread) + tailLift(Math.abs(x - beamX), edge, tail, G.bandTailPosition, G.bandTailCurve);
          bandYs[i] = base - apex * y;
        }
        bandX0 = x0;
        bandStep = (x1 - x0) / BAND_SAMPLES || 1;
        bandSigma = Math.max(0.9, 1.5 * G.bandWidth * (1 + 0.35 * lvl));
        bandDy = (4 + 12 * G.bandAberration * (0.35 + 0.65 * lvl)) * 0.55;
      }

      // ── Thinking's comet lean ────────────────────────────────────────
      let sumL = 0;
      let sumX = 0;
      for (let i = 0; i < N; i++) {
        sumL += lobeL[i];
        sumX += lobeX[i] * lobeL[i];
      }
      const centre = sumL > 1e-4 ? sumX / sumL : cw / 2;
      if (travelX === travelX && dt > 0) travelV += ((centre - travelX) / dt - travelV) * (1 - Math.exp(-dt / 0.08));
      travelX = centre;
      leanCx = centre;
      leanDir = morph > 0.02 && !still ? Math.max(-1, Math.min(1, travelV / (cw * 0.33))) * morph : 0;
      if (leanDir !== 0) {
        const peak = lobeField(centre, ch, ch, fade);
        let halfW = 8;
        if (peak > 0.01) {
          for (let d = 4; d < cw / 2; d += 4) {
            if (lobeField(centre + d, ch, ch, fade) + lobeField(centre - d, ch, ch, fade) < peak) break;
            halfW = d;
          }
        }
        leanW = halfW;
        leanTail = Math.max(24, halfW * 3.2);
      }

      let top = Math.max(0, ch - mry);
      if (bandAlpha > 0.004) for (let i = 0; i <= BAND_SAMPLES; i++) top = Math.min(top, bandYs[i] - 3 * bandSigma - bandDy);
      top = Math.max(0, top);

      // ── Paint the cells ──────────────────────────────────────────────
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      const pitch = Math.max(3, p.cell);
      const size = Math.max(1, pitch - Math.max(0.6, pitch * 0.22));
      const ghostSize = size * 0.42;
      const dustSize = size * 0.8;
      const cols = Math.ceil(cw / pitch);
      const rows = Math.ceil(ch / pitch);
      const y0 = ch - rows * pitch;
      const xOff = (cw - cols * pitch) / 2;

      // Dust fades on its own clock
      const n = cols * rows;
      if (dust.length !== n || dustCols !== cols) {
        dust = new Float32Array(n);
        dustC = new Int32Array(n);
        dustCols = cols;
        dustAny = false;
      } else if (dustAny && dt > 0) {
        const k = Math.exp(-dt / G.dust);
        let any = false;
        for (let i = 0; i < n; i++) {
          if (dust[i] <= 0) continue;
          dust[i] *= k;
          if (dust[i] < 0.02) dust[i] = 0;
          else any = true;
        }
        dustAny = any;
      }
      const drawDust = (m: number, c: number, r: number, x: number, y: number) => {
        const d = dust[m];
        if (!(d > 0)) return false;
        const th = 0.22 + 0.78 * hash(c + 17, r + 31);
        if (d < th) return false;
        const a = Math.min(1, (d - th) * 5) * 0.9;
        const rgb = dustC[m];
        ctx.fillStyle = `rgba(${(rgb >> 16) & 255},${(rgb >> 8) & 255},${rgb & 255},${a.toFixed(3)})`;
        const dp = new Path2D();
        cellPath(dp, x, y, dustSize);
        ctx.fill(dp);
        return true;
      };

      const lit = new Map<number, Path2D>();
      const ghosts = new Map<number, Path2D>();
      const bandLit = new Map<number, Path2D>();
      for (let r = rows - 1; r >= 0; r--) {
        const y = y0 + (r + 0.5) * pitch;
        if (y + pitch < top && !dustAny) break;
        for (let c = 0; c < cols; c++) {
          const x = xOff + (c + 0.5) * pitch;
          const m = r * cols + c;
          const v0 = y + pitch < top ? 0 : 1 - (1 - sample(x, y, ch, fade, beamX, mrx, mry) * presence) * (1 - bandV);
          if (v0 <= 0.004) {
            drawDust(m, c, r, x, y);
            continue;
          }
          // Lifted, so the glow's soft edges still read as scattered cells
          const v = Math.min(1, Math.pow(v0, 0.65) * 1.15);
          const th = BAYER[(r & 3) * 4 + (c & 3)];
          const on = v >= th * 0.92 + 0.03;
          if (!on) {
            if (drawDust(m, c, r, x, y)) continue;
            if (v < 0.06) continue;
          }
          if (!blend()) continue;
          // The core whitens where the glow is strongest, then each channel is cut to a few levels
          const whiten = Math.max(0, v - 0.7) / 0.3;
          const ch3 = (u: number) => Math.min(q, Math.floor((u + (1 - u) * whiten * 0.6) * q + th));
          const key = (ch3(mix[0]) * LEVELS + ch3(mix[1])) * LEVELS + ch3(mix[2]);
          const into = on ? lit : ghosts;
          let path = into.get(key);
          if (!path) into.set(key, (path = new Path2D()));
          const s = on ? size * (1 + BAND_GROW * bandV) : ghostSize;
          cellPath(path, x, y, s);
          if (on && bandV > BAND_GLOW_MIN) {
            let bp = bandLit.get(key);
            if (!bp) bandLit.set(key, (bp = new Path2D()));
            cellPath(bp, x, y, s);
          }
          if (on && morph > 0.05 && v >= 0.3) {
            const d = Math.min(1, v * morph);
            if (d > dust[m]) {
              const c8 = (u: number) => Math.round((ch3(u) / q) * 255);
              dust[m] = d;
              dustC[m] = (c8(mix[0]) << 16) | (c8(mix[1]) << 8) | c8(mix[2]);
              dustAny = true;
            }
          }
        }
      }
      ctx.globalAlpha = GHOST_ALPHA;
      ghosts.forEach((path, key) => {
        ctx.fillStyle = style(key);
        ctx.fill(path);
      });
      ctx.globalAlpha = 1;
      lit.forEach((path, key) => {
        ctx.fillStyle = style(key);
        ctx.fill(path);
      });

      // ── The halo: the picture, small, for CSS to blur ────────────────
      const gw = Math.max(1, Math.ceil(cw / HALO_DOWNSCALE));
      const gh = Math.max(1, Math.ceil(ch / HALO_DOWNSCALE));
      if (haloCanvas.width !== gw || haloCanvas.height !== gh) {
        haloCanvas.width = gw;
        haloCanvas.height = gh;
      }
      hctx.setTransform(1, 0, 0, 1, 0, 0);
      hctx.globalCompositeOperation = "source-over";
      hctx.clearRect(0, 0, gw, gh);
      hctx.imageSmoothingEnabled = true;
      hctx.imageSmoothingQuality = "high";
      hctx.drawImage(canvas, 0, 0, gw, gh);
      if (bandLit.size) {
        // The band again on its own, so its line blooms without lifting the field
        hctx.setTransform(gw / cw, 0, 0, gh / ch, 0, 0);
        hctx.globalCompositeOperation = "lighter";
        for (let pass = 0; pass < 2; pass++) {
          bandLit.forEach((path, key) => {
            hctx.fillStyle = style(key);
            hctx.fill(path);
          });
        }
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div aria-hidden className={className}>
      <canvas
        ref={haloRef}
        className="absolute inset-0 h-full w-full"
        style={{ filter: "blur(7px) saturate(1.3)", opacity: G.halo }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
