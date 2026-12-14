"use client";

import { useEffect, useState } from "react";
import { VoiceGlow, PALETTES, type GlowMode } from "@/components/voice-glow";
import { useMicLevel, type MicStatus } from "@/lib/audio/useMicLevel";
import { persona, practiceScript } from "@/lib/data/practice";
import { useScriptPlayer, type Phase, type Stage } from "./useScriptPlayer";
import { Transcript } from "./Transcript";
import { Mark } from "@/components/shell/Mark";
import { DocumentsReady } from "./DocumentsReady";

export function PracticeRoom() {
  const mic = useMicLevel();
  const micLive = mic.status === "live";
  const player = useScriptPlayer(practiceScript, { micLive, getMicLevel: mic.getLevel });
  const [docsNoteOpen, setDocsNoteOpen] = useState(true);
  const { phase, turnIndex, wordsShown, stage } = player;

  const speaker = phase === "running" ? practiceScript[turnIndex]?.speaker : undefined;

  const glowMode: GlowMode =
    phase !== "running"
      ? micLive
        ? "listening"
        : "idle"
      : stage === "between"
        ? "idle"
        : stage;
  // Counsel sits to the left, you to the right; the dither leans toward whoever has the floor
  const glowLean = phase !== "running" || stage === "thinking" ? 0 : speaker === "you" ? 0.6 : -0.6;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        setDocsNoteOpen(false);
        return;
      }
      if (e.code !== "Space" || e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      player.skip();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [player]);

  const begin = async (withMic: boolean) => {
    if (withMic) await mic.start();
    player.start();
  };

  return (
    <div className="flex h-[calc(100dvh-9rem)] min-h-[32rem] flex-col md:h-auto md:min-h-0 md:flex-1">
      <div className="shrink-0">
        <h1 className="font-display text-4xl font-semibold leading-[1.15] tracking-tight">Practice</h1>
      </div>

      <div className="relative min-h-0 flex-1">
        {phase === "intro" ? (
          <Intro micStatus={mic.status} onBegin={begin} />
        ) : (
          <Transcript
            script={practiceScript}
            phase={phase}
            turnIndex={turnIndex}
            wordsShown={wordsShown}
            stage={stage}
            onRestart={player.reset}
          />
        )}
      </div>

      <div className="relative mx-auto mt-4 w-full max-w-2xl shrink-0">
        <DocumentsReady open={docsNoteOpen && phase === "intro"} onClose={() => setDocsNoteOpen(false)} />
        <div className="relative z-10 h-32 overflow-hidden rounded-3xl border border-line bg-surface">
          <VoiceGlow
            look="dither"
            cell={4}
            level={player.getLevel}
            mode={glowMode}
            palette={PALETTES.spectrum}
            lean={glowLean}
            sensitivity={1.1}
            reach={0.8}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />
          <Dock
            phase={phase}
            stage={stage}
            speaker={speaker}
            micStatus={mic.status}
            onSkip={player.skip}
            onToggleMic={() => (micLive ? mic.stop() : void mic.start())}
            onEnd={() => {
              mic.stop();
              player.reset();
            }}
          />
        </div>
      </div>
    </div>
  );
}

function Intro({
  micStatus,
  onBegin,
}: {
  micStatus: ReturnType<typeof useMicLevel>["status"];
  onBegin: (withMic: boolean) => void;
}) {
  return (
    <div className="absolute inset-0 flex overflow-y-auto py-6">
      <div className="m-auto w-full max-w-md text-center">
        <div className="flex justify-center">
          <Mark size={36} blinkDelay={-2.4} />
        </div>
        <h2 className="mt-4 font-display text-2xl font-semibold tracking-tight">{persona.name}</h2>

        <div className="mt-5 flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => onBegin(false)}
            className="w-full rounded-full bg-fg px-4 py-2 text-sm font-medium text-bg transition-opacity hover:opacity-90 sm:w-auto"
          >
            Watch the demo
          </button>
          <button
            type="button"
            onClick={() => onBegin(true)}
            className="w-full rounded-full border border-line px-4 py-2 text-sm text-fg transition-colors hover:bg-surface-hover sm:w-auto"
          >
            Read your lines aloud
          </button>
        </div>
        <p className="mx-auto mt-4 max-w-sm text-xs leading-5 text-muted">
          {micStatus === "denied"
            ? "Microphone blocked. The demo will play without it."
            : `${persona.name}'s replies are scripted. Your mic only moves the visualiser and your own lines, and the audio never leaves your browser.`}
        </p>
      </div>
    </div>
  );
}

function Dock({
  phase,
  stage,
  speaker,
  micStatus,
  onSkip,
  onToggleMic,
  onEnd,
}: {
  phase: Phase;
  stage: Stage;
  speaker?: "counsel" | "you";
  micStatus: MicStatus;
  onSkip: () => void;
  onToggleMic: () => void;
  onEnd: () => void;
}) {
  const micLive = micStatus === "live";
  const micBlocked = micStatus === "denied" || micStatus === "unavailable";
  const status =
    phase === "intro"
      ? micLive
        ? "Listening…"
        : "Ready when you are"
      : phase === "done"
        ? "Negotiation closed"
        : stage === "thinking"
          ? `${persona.name} is thinking…`
          : stage === "listening"
            ? "Your turn. Read the line aloud"
            : speaker === "you"
              ? "Listening to you"
              : `${persona.name} is speaking…`;

  // Nothing to end until a session is running or the mic is on
  const canEnd = phase !== "intro" || micLive;

  return (
    <div className="relative flex h-full flex-col justify-between p-4">
      <p className="px-1 text-[15px] text-muted" aria-live="polite">
        {status}
      </p>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 rounded-full border border-white/5 bg-white/[0.06] py-1 pr-3 pl-1 text-sm text-fg-soft backdrop-blur-sm">
          <span className="flex size-7 items-center justify-center rounded-full bg-white/[0.08]">
            <Mark size={13} blinkDelay={-4.9} />
          </span>
          {persona.name}
        </span>
        <div className="flex items-center gap-2">
          {phase === "running" && (
            <button type="button" onClick={onSkip} className={`${ROUND} h-9 gap-1.5 px-3.5 text-sm`}>
              Skip <kbd className="font-mono text-[11px] text-muted">space</kbd>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMic}
            disabled={micBlocked || micStatus === "requesting"}
            aria-pressed={micLive}
            aria-label={micLive ? "Turn microphone off" : "Turn microphone on"}
            title={micBlocked ? "Microphone isn't available" : undefined}
            className={`${ROUND} size-9 ${micLive ? "bg-white/[0.14] text-fg" : ""} ${
              micStatus === "requesting" ? "animate-pulse" : ""
            }`}
          >
            <MicIcon off={!micLive} />
          </button>
          <button
            type="button"
            onClick={onEnd}
            disabled={!canEnd}
            aria-label="End session"
            className={`${ROUND} size-9`}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
              <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

const ROUND =
  "flex items-center justify-center rounded-full border border-white/5 bg-white/[0.06] text-fg-soft backdrop-blur-sm transition-colors hover:bg-white/10 disabled:pointer-events-none disabled:opacity-40";

function MicIcon({ off }: { off: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="5.75" y="1.75" width="4.5" height="8" rx="2.25" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.25"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {off && <path d="M2.5 2.5l11 11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />}
    </svg>
  );
}
