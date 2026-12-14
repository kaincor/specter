"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Blocks that fade in on their own. Anything inside one of these comes in with it. */
const BLOCKS = "h1, h2, h3, p, li, pre, [data-reveal]";
/** Gap between blocks that come into view together. */
const STAGGER_MS = 70;
const MAX_STAGGER_MS = 420;

/**
 * Fades the page in block by block as it scrolls into view. Blocks that arrive together,
 * like the cards in a grid, come in one after another.
 */
export function ScrollReveal({ children, className }: { children: ReactNode; className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.dataset.ready = "";
      return;
    }

    // The outermost matching blocks only, so a card and the text inside it move as one.
    // Text only screen readers see has nothing to fade, so it doesn't take a slot in the stagger.
    const blocks = Array.from(root.querySelectorAll<HTMLElement>(BLOCKS)).filter(
      (el) =>
        !el.classList.contains("sr-only") &&
        (!el.parentElement?.closest(BLOCKS) || !root.contains(el.parentElement.closest(BLOCKS))),
    );
    for (const el of blocks) el.classList.add("reveal");
    root.dataset.ready = "";

    const observer = new IntersectionObserver(
      (entries) => {
        const arriving = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
        arriving.forEach((entry, i) => {
          const el = entry.target as HTMLElement;
          el.style.transitionDelay = `${Math.min(i * STAGGER_MS, MAX_STAGGER_MS)}ms`;
          el.classList.add("revealed");
          observer.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const el of blocks) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={rootRef} data-reveal-root className={className}>
      {children}
    </div>
  );
}
