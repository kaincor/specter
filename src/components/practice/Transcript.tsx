"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import type { Turn } from "@/lib/data/practice";
import { persona, practiceOutcome } from "@/lib/data/practice";
import type { Phase, Stage } from "./useScriptPlayer";

type Props = {
  script: Turn[];
  phase: Phase;
  turnIndex: number;
  wordsShown: number;
  stage: Stage;
  onRestart: () => void;
};

export function Transcript({ script, phase, turnIndex, wordsShown, stage, onRestart }: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turnIndex, wordsShown, phase]);

  const visible = script.slice(0, Math.min(turnIndex + 1, script.length));

  return (
    <ol className="mx-auto flex w-full max-w-2xl flex-col gap-6 pt-[22vh] pb-16" aria-live="polite">
      {visible.map((turn, i) => {
        const isCurrent = i === turnIndex && phase === "running";
        const isCounsel = turn.speaker === "counsel";
        const words = turn.text.split(" ");

        // Opposing counsel's current line only shows what's been said.
        // Your current line shows in full, faint, so you can read it aloud.
        if (isCurrent && isCounsel && wordsShown === 0) {
          return stage === "thinking" ? (
            <li key={turn.id} className="flex items-center gap-2 text-sm text-muted">
              <span className="text-counsel">{persona.name}</span>
              <ThinkingDots />
            </li>
          ) : null;
        }

        const age = turnIndex - i;
        const fade = phase === "done" ? "opacity-90" : age >= 3 ? "opacity-35" : age === 2 ? "opacity-55" : "opacity-100";

        return (
          <li key={turn.id} className={`transition-opacity duration-700 ${isCurrent ? "opacity-100" : fade}`}>
            <p className={`mb-1.5 font-mono text-[11px] tracking-wide uppercase ${isCounsel ? "text-counsel" : "text-you"}`}>
              {isCounsel ? persona.name : "You"}
            </p>
            <p className="font-display text-base font-medium leading-relaxed tracking-tight text-balance md:text-lg">
              {isCurrent
                ? words.map((word, w) =>
                    w < wordsShown ? (
                      <span key={w} className="word-in">
                        {word}{" "}
                      </span>
                    ) : isCounsel ? null : (
                      <span key={w} className="text-muted/50">
                        {word}{" "}
                      </span>
                    ),
                  )
                : turn.text}
            </p>
            {isCurrent && !isCounsel && turn.coaching && <p className="mt-2 text-sm text-muted">{turn.coaching}</p>}
          </li>
        );
      })}

      {phase === "done" && (
        <li className="word-in rounded-2xl border border-line bg-surface p-6">
          <p className="font-mono text-[11px] tracking-wide text-muted uppercase">Outcome</p>
          <p className="mt-2 font-display text-5xl font-semibold tracking-tight">{practiceOutcome.split}</p>
          <p className="mt-1 text-sm text-emerald-300">{practiceOutcome.verdict}</p>
          <ul className="mt-4 grid gap-1.5 text-sm text-fg-soft sm:grid-cols-2">
            {practiceOutcome.terms.map((term) => (
              <li key={term}>· {term}</li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="rounded-full bg-fg px-4 py-2 text-sm font-medium text-bg transition-opacity hover:opacity-90"
            >
              Practise again
            </button>
            <Link
              href="/results"
              className="rounded-full border border-line px-4 py-2 text-sm text-fg transition-colors hover:bg-surface-hover"
            >
              Compare the simulated runs
            </Link>
          </div>
        </li>
      )}
      <div ref={endRef} />
    </ol>
  );
}

function ThinkingDots() {
  return (
    <span className="inline-flex gap-1" aria-label="thinking">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-1 animate-pulse rounded-full bg-muted"
          style={{ animationDelay: `${i * 160}ms` }}
        />
      ))}
    </span>
  );
}
