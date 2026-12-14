import type { Metadata } from "next";

export const metadata: Metadata = { title: "Run status" };

export default function RunStatusPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl font-semibold leading-[1.15] tracking-tight">Run status</h1>
      <p className="mt-3 text-sm leading-[22px] text-fg-soft">
        Simulated negotiation runs and their progress will live here.
      </p>
    </div>
  );
}
