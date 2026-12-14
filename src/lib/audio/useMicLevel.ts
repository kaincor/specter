"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type MicStatus = "off" | "requesting" | "live" | "denied" | "unavailable";

// Loudness window in dBFS. Below the floor reads as silence, the ceiling as full.
const FLOOR_DB = -58;
const CEIL_DB = -16;

/**
 * Live microphone loudness from the Web Audio API.
 * `getLevel` returns 0–1 and is cheap enough to call every animation frame.
 */
export function useMicLevel() {
  const [status, setStatus] = useState<MicStatus>("off");
  const levelRef = useRef(0);
  const teardownRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    teardownRef.current?.();
    teardownRef.current = null;
    levelRef.current = 0;
    setStatus("off");
  }, []);

  const start = useCallback(async () => {
    if (teardownRef.current) return true;
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("unavailable");
      return false;
    }
    setStatus("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const audio = new AudioContext();
      const source = audio.createMediaStreamSource(stream);
      const analyser = audio.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);

      const samples = new Float32Array(analyser.fftSize);
      let raf = 0;
      const read = () => {
        analyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
        const rms = Math.sqrt(sum / samples.length);
        const db = 20 * Math.log10(rms + 1e-8);
        const n = (db - FLOOR_DB) / (CEIL_DB - FLOOR_DB);
        levelRef.current = n < 0 ? 0 : n > 1 ? 1 : n;
        raf = requestAnimationFrame(read);
      };
      read();

      teardownRef.current = () => {
        cancelAnimationFrame(raf);
        source.disconnect();
        stream.getTracks().forEach((track) => track.stop());
        void audio.close();
      };
      setStatus("live");
      return true;
    } catch (error) {
      const denied = error instanceof DOMException && error.name === "NotAllowedError";
      setStatus(denied ? "denied" : "unavailable");
      return false;
    }
  }, []);

  useEffect(() => () => teardownRef.current?.(), []);

  const getLevel = useCallback(() => levelRef.current, []);

  return { status, start, stop, getLevel };
}
