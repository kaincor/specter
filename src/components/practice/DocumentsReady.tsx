"use client";

import { useEffect, useState } from "react";
import { sampleCase } from "@/lib/data/case";
import { persona } from "@/lib/data/practice";

/** How long each starter question stays up before the next fades in. */
const HOLD_MS = 4200;
/** How far the note tucks under the voice box, so it reads as rising out from behind it. */
const TUCK = "1.5rem";

/**
 * A small note that rises out from behind the voice box once your documents are in.
 * It sits behind the box in the stacking order, so sliding it down hides it under the box.
 */
export function DocumentsReady({ open, onClose }: { open: boolean; onClose: () => void }) {
  const questions = sampleCase.askAbout;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => setShown((i) => (i + 1) % questions.length), HOLD_MS);
    return () => window.clearInterval(id);
  }, [open, questions.length]);

  return (
    // Clips the note at the line where it tucks under the box, so it never shows below it mid-slide
    <div
      style={{ bottom: `calc(100% - ${TUCK})` }}
      className={`absolute inset-x-4 z-0 overflow-hidden pt-6 sm:inset-x-6 ${open ? "" : "pointer-events-none"}`}
    >
      <div
        role="dialog"
        aria-label="Ask about your documents"
        aria-hidden={!open}
        inert={!open}
        style={{ paddingBottom: `calc(${TUCK} + 0.75rem)` }}
        className={`relative rounded-t-2xl border border-white/[0.06] bg-surface/55 px-3.5 pt-3 text-left shadow-[0_-12px_40px_-24px_rgba(0,0,0,0.6)] backdrop-blur-md origin-bottom transition-[translate,scale,opacity] duration-700 ease-[cubic-bezier(0.45,0,0.2,1)] motion-reduce:transition-none ${
          open
            ? "translate-y-0 scale-100 opacity-100 delay-300 starting:translate-y-full starting:scale-[0.97] starting:opacity-0"
            : "translate-y-full scale-[0.97] opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-fg"
        >
          <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden>
            <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>

        <p className="pr-8 text-[13px] leading-5 text-fg-soft">
          Ask {persona.name} anything about your uploaded documents
        </p>

        <p className="mt-2 text-[11px] text-muted">Try asking</p>
        {/* Every question shares one grid cell, so the box keeps the tallest one's height while they crossfade */}
        <div className="mt-1.5 grid rounded-lg bg-white/[0.05] px-2.5 py-2">
          {questions.map((q, i) => (
            <p
              key={q.question}
              aria-hidden={i !== shown}
              className={`[grid-area:1/1] text-[13px] leading-[18px] font-medium transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${
                i === shown ? "opacity-100" : "opacity-0"
              }`}
            >
              “{q.question}”
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
