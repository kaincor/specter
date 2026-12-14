"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * The upload button. It opens the file picker, and alongside it a short note explaining that
 * a sample case is already loaded for the demo.
 */
export function UploadButton({ caseTitle, onPick }: { caseTitle: string; onPick: () => void }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const noteId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointer = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          onPick();
        }}
        aria-expanded={open}
        aria-controls={noteId}
        className="group flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface pr-3.5 pl-2.5 text-[13px] text-fg-soft transition-[background-color,border-color,color,scale] duration-200 hover:border-white/15 hover:bg-surface-hover hover:text-fg active:scale-[0.97] aria-expanded:border-white/15 aria-expanded:bg-surface-hover aria-expanded:text-fg"
      >
        <span className="flex size-4 items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:rotate-90">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
            <path d="M6 1.5v9M1.5 6h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </span>
        Upload
      </button>

      {open && (
        <div
          id={noteId}
          role="dialog"
          aria-label="About the sample case"
          className="absolute top-full right-0 z-20 mt-2 w-72 origin-top-right rounded-xl border border-white/[0.06] bg-surface/80 p-3.5 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.7)] backdrop-blur-md transition-[opacity,scale,translate] duration-200 ease-out starting:-translate-y-1 starting:scale-[0.97] starting:opacity-0 motion-reduce:transition-none"
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-fg"
          >
            <svg width="9" height="9" viewBox="0 0 12 12" fill="none" aria-hidden>
              <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
          <p className="pr-6 text-[13px] font-medium text-fg">A sample case is already uploaded</p>
          <p className="mt-1.5 text-[13px] leading-5 text-fg-soft">
            For this demo, the {caseTitle} is preloaded with its term sheet, patent schedule and board memo, so you can
            go straight to the runs and practice. Anything you add stays in your browser.
          </p>
        </div>
      )}
    </div>
  );
}
