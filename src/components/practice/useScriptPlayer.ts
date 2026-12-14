"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Turn } from "@/lib/data/practice";
import { timeWords, voiceLevel } from "@/lib/audio/synthVoice";

export type Phase = "intro" | "running" | "done";
export type Stage = "between" | "thinking" | "speaking" | "listening";

const WORD_MS = 230; // pace for revealing your line from your voice
const THINK_MS = 1300;
const PRE_ROLL_MS = 450;
const TAIL_MS = 750;
const VOICE_THRESHOLD = 0.14;
const SILENCE_AFTER_LINE_MS = 600;
const SILENCE_GIVE_UP_MS = 1800;

type Options = {
  micLive: boolean;
  getMicLevel: () => number;
};

/**
 * Plays the scripted negotiation turn by turn.
 * Opposing counsel's lines are revealed on a timer with a synthetic voice level for the glow.
 * Your lines follow your real voice when the microphone is on: words appear while you speak,
 * and the turn ends when you go quiet. With the microphone off they play like counsel's.
 */
export function useScriptPlayer(script: Turn[], options: Options) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [turnIndex, setTurnIndex] = useState(0);
  const [wordsShown, setWordsShown] = useState(0);
  const [stage, setStage] = useState<Stage>("between");

  const optionsRef = useRef(options);
  const phaseRef = useRef<Phase>("intro");
  const stageRef = useRef<Stage>("between");
  const synthRef = useRef(0);
  const skipRef = useRef(false);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    if (phase !== "running") return;
    const turn = script[turnIndex];
    if (!turn) return;

    const words = turn.text.split(" ");
    const timings = timeWords(words, turnIndex + 1);
    // Where each sentence starts, so the voice can drift down across it
    const sentenceStart = words.map((_, i) => {
      let j = i;
      while (j > 0 && !/[.?!]$/.test(words[j - 1])) j--;
      return j;
    });
    const sentenceEnd = words.map((_, i) => {
      let j = i;
      while (j < words.length - 1 && !/[.?!]$/.test(words[j])) j++;
      return j;
    });
    const fromMic = turn.speaker === "you" && optionsRef.current.micLive;

    let current: Stage = turn.speaker === "counsel" ? "thinking" : fromMic ? "listening" : "between";
    let stageStart = performance.now();
    let last = stageStart;
    let shown = 0;
    let wordClock = 0;
    let doneAt = 0;
    let voiced = 0;
    let silent = 0;
    let spoke = false;
    let raf = 0;

    const go = (next: Stage, now: number) => {
      current = next;
      stageStart = now;
      stageRef.current = next;
      setStage(next);
    };

    const reveal = (n: number) => {
      if (n === shown) return;
      shown = n;
      setWordsShown(n);
    };

    const finish = () => {
      synthRef.current = 0;
      stageRef.current = "between";
      setStage("between");
      setWordsShown(0);
      if (turnIndex + 1 >= script.length) {
        setTurnIndex(script.length);
        setPhase("done");
      } else {
        setTurnIndex(turnIndex + 1);
      }
    };

    const loop = (now: number) => {
      const dt = now - last;
      last = now;
      const elapsed = now - stageStart;

      if (skipRef.current) {
        skipRef.current = false;
        finish();
        return;
      }

      if (current === "thinking") {
        synthRef.current = 0;
        if (elapsed > THINK_MS) go("speaking", now);
      } else if (current === "between") {
        if (elapsed > PRE_ROLL_MS) go("speaking", now);
      } else if (current === "speaking") {
        wordClock += dt;
        let n = shown;
        while (n < words.length && wordClock >= timings[n].ms) {
          wordClock -= timings[n].ms;
          n++;
        }
        reveal(n);

        if (n < words.length) {
          const span = sentenceEnd[n] - sentenceStart[n];
          const progress = span > 0 ? (n - sentenceStart[n]) / span : 0;
          synthRef.current = voiceLevel(timings[n], wordClock, now, progress);
        } else {
          synthRef.current = 0;
          doneAt ||= now;
          if (now - doneAt > TAIL_MS) return finish();
        }
      } else if (current === "listening") {
        const level = optionsRef.current.getMicLevel();
        if (level > VOICE_THRESHOLD) {
          voiced += dt;
          silent = 0;
          spoke = true;
        } else {
          silent += dt;
        }
        reveal(Math.min(words.length, Math.floor(voiced / (WORD_MS * 1.1))));
        if ((shown >= words.length && silent > SILENCE_AFTER_LINE_MS) || (spoke && silent > SILENCE_GIVE_UP_MS)) {
          return finish();
        }
      }

      raf = requestAnimationFrame(loop);
    };

    stageRef.current = current;
    raf = requestAnimationFrame((now) => {
      setStage(current);
      last = now;
      stageStart = now;
      raf = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(raf);
  }, [phase, turnIndex, script]);

  const start = useCallback(() => {
    skipRef.current = false;
    synthRef.current = 0;
    setTurnIndex(0);
    setWordsShown(0);
    setPhase("running");
  }, []);

  const reset = useCallback(() => {
    skipRef.current = false;
    synthRef.current = 0;
    stageRef.current = "between";
    setStage("between");
    setTurnIndex(0);
    setWordsShown(0);
    setPhase("intro");
  }, []);

  const skip = useCallback(() => {
    if (phaseRef.current === "running") skipRef.current = true;
  }, []);

  /** Level for the glow: your microphone while it's your turn (or before starting), otherwise the synthetic voice. */
  const getLevel = useCallback(() => {
    const { micLive, getMicLevel } = optionsRef.current;
    if (phaseRef.current !== "running") return micLive ? getMicLevel() : 0;
    return stageRef.current === "listening" ? getMicLevel() : synthRef.current;
  }, []);

  return { phase, turnIndex, wordsShown, stage, start, reset, skip, getLevel };
}
