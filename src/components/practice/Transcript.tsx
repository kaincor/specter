"use client";

import { useEffect, useRef, useState } from "react";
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

/** How close to the bottom counts as "at the latest line", in pixels. */
const STICK_PX = 48;
/** A scroll this soon after a wheel, touch, key or pointer press is the reader's, not ours. */
const USER_SCROLL_MS = 400;

export function Transcript({ script, phase, turnIndex, wordsShown, stage, onRestart }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  // Follow the newest words only while the reader is at the bottom. Scrolling up to reread
  // pauses it; scrolling back down, or the jump button, picks it up again.
  const [following, setFollowing] = useState(true);
  const followingRef = useRef(true);
  const lastUserInput = useRef(0);

  const follow = (on: boolean) => {
    followingRef.current = on;
    setFollowing(on);
  };

  const toLatest = (behavior: ScrollBehavior) => {
    const el = scrollRef.current;
    // Scroll only this panel. scrollIntoView would also drag the page along with it
    el?.scrollTo({ top: el.scrollHeight, behavior });
  };

  useEffect(() => {
    if (followingRef.current) toLatest("smooth");
  }, [turnIndex, wordsShown, phase]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_PX;
    if (atBottom) {
      if (!followingRef.current) follow(true);
    } else if (followingRef.current && performance.now() - lastUserInput.current < USER_SCROLL_MS) {
      follow(false);
    }
  };
  const markUserInput = () => {
    lastUserInput.current = performance.now();
  };

  const visible = script.slice(0, Math.min(turnIndex + 1, script.length));

  return (
    <div className="absolute inset-0">
      <div
        ref={scrollRef}
        onScroll={onScroll}
        onWheel={markUserInput}
        onTouchMove={markUserInput}
        onPointerDown={markUserInput}
        onKeyDown={markUserInput}
        className="h-full overflow-y-auto overscroll-contain [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_88%,transparent)]"
      >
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
            // Older lines dim while you follow along, and come back to full when you scroll up to reread them
            const fade =
              phase === "done" || !following
                ? "opacity-90"
                : age >= 3
                  ? "opacity-35"
                  : age === 2
                    ? "opacity-55"
                    : "opacity-100";

            return (
              <li key={turn.id} className={`transition-opacity duration-700 ${isCurrent ? "opacity-100" : fade}`}>
                <p
                  className={`mb-1.5 font-mono text-[11px] tracking-wide uppercase ${isCounsel ? "text-counsel" : "text-you"}`}
                >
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
                  Practice again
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
        </ol>
      </div>

      {!following && phase === "running" && (
        <button
          type="button"
          onClick={() => {
            follow(true);
            toLatest("smooth");
          }}
          className="word-in absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/5 bg-surface/80 px-3.5 py-1.5 text-sm text-fg-soft shadow-lg backdrop-blur-md transition-colors hover:bg-surface-hover"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
            <path
              d="M6 2v8M2.5 6.5 6 10l3.5-3.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Jump to latest
        </button>
      )}
    </div>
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
