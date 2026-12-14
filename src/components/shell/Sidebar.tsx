"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { Mark } from "./Mark";

type Item = { href: string; label: string; icon: ComponentType };

const NAV: Item[] = [
  { href: "/how-it-works", label: "How it works", icon: InfoIcon },
  { href: "/", label: "Upload", icon: UploadIcon },
  { href: "/runs", label: "Run status", icon: PulseIcon },
  { href: "/results", label: "View runs", icon: TranscriptIcon },
  { href: "/practice", label: "Practice", icon: VoiceIcon },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="relative z-10 flex shrink-0 flex-col gap-6 px-4 pt-6 pb-4 md:sticky md:top-0 md:h-dvh md:w-60 md:gap-8 md:px-5">
      <Link href="/" className="flex items-center gap-2.5 px-1.5">
        <Mark />
        <span className="font-display text-lg font-semibold tracking-tight">Specter</span>
      </Link>

      <nav className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors md:text-sm ${
                active ? "bg-active text-fg" : "text-fg-soft hover:bg-surface-hover hover:text-fg"
              }`}
            >
              <span
                className={`flex size-6 items-center justify-center rounded-md border transition-colors ${
                  active ? "border-white/10 bg-white/10 text-fg" : "border-line bg-surface text-muted"
                }`}
              >
                <Icon />
              </span>
              {label}
            </Link>
          );
        })}
      </nav>

    </aside>
  );
}

function InfoIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="5.75" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 7.25V11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="8" cy="5" r="0.85" fill="currentColor" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M8 10.5V2.5M8 2.5 5 5.5M8 2.5l3 3M2.5 10v2.5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PulseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M1.5 8h3l1.5-4 3 8 1.5-4h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TranscriptIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M3 3.5h10M3 6.5h7M3 9.5h10M3 12.5h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function VoiceIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M2.5 7v2M5 5v6M8 3v10M11 5v6M13.5 7v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
