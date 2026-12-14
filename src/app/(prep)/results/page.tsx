import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "View runs" };

export default function ResultsPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl font-semibold leading-[1.15] tracking-tight">View runs</h1>
      <p className="mt-3 text-sm leading-[22px] text-fg-soft">
        Transcripts from each run, and a summary of which strategies worked, will live here.
      </p>
      <Link
        href="/practice"
        className="mt-8 inline-block rounded-full bg-fg px-4 py-2 text-sm font-medium text-bg transition-opacity hover:opacity-90"
      >
        Practise against opposing counsel
      </Link>
    </div>
  );
}
