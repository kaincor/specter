import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "How it works" };

const ORIGINAL_REPO = "https://github.com/akshgarg7/Specter";

const STEPS = [
  {
    href: "/",
    label: "Upload",
    body: "Drop in the case you're preparing for: term sheets, schedules, board memos. Specter reads them and pulls the past cases that look most like yours.",
  },
  {
    href: "/runs",
    label: "Run status",
    body: "Specter plays the negotiation out many times over, with one agent for each side, and shows each run as it finishes.",
  },
  {
    href: "/results",
    label: "View runs",
    body: "Read the simulated transcripts and see which openings, concessions and trades held up, and which fell apart.",
  },
  {
    href: "/practice",
    label: "Practice",
    body: "Negotiate out loud against Specter as opposing counsel. It argues from what worked in the runs, and you can ask it about any part of your documents.",
  },
];

const PIPELINE = ["Your documents", "Precedent retrieval", "100 simulated runs", "Opposing counsel persona", "Live voice"];

export default function HowItWorksPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl font-semibold leading-[1.15] tracking-tight">How it works</h1>
      <p className="mt-3 max-w-2xl text-sm leading-[22px] text-fg-soft">
        Specter helps lawyers prepare for a negotiation. You bring the case, it studies how deals like yours have gone
        before, rehearses the negotiation against itself, then sits across the table from you as opposing counsel.
      </p>

      <Section title="Using Specter">
        <ol className="grid gap-3 sm:grid-cols-2">
          {STEPS.map((step, i) => (
            <li key={step.href}>
              <Link
                href={step.href}
                className="block h-full rounded-2xl border border-line bg-surface p-4 transition-colors hover:bg-surface-hover"
              >
                <p className="font-mono text-[11px] text-muted">{String(i + 1).padStart(2, "0")}</p>
                <p className="mt-1.5 text-sm font-medium">{step.label}</p>
                <p className="mt-1.5 text-sm leading-[22px] text-fg-soft">{step.body}</p>
              </Link>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Under the hood">
        <p className="text-sm leading-[22px] text-fg-soft">
          The original Specter, built for a hackathon in October 2024, runs every case through the same pipeline.
        </p>

        <ol className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-2 text-[13px]">
          {PIPELINE.map((stage, i) => (
            <li key={stage} className="flex items-center gap-1.5">
              <span className="rounded-full border border-line bg-surface px-3 py-1 text-fg-soft">{stage}</span>
              {i < PIPELINE.length - 1 && <Arrow />}
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-col gap-3">
          <Stage n="1" title="Precedent retrieval">
            Case files are split into chunks, and before each chunk is embedded it gets a short summary of where it sits
            in its document. That&rsquo;s contextual retrieval: a clause that only says &ldquo;the parties agree to
            the above&rdquo; still knows which deal and which section it came from, so searches for outcomes, tactics
            and holdings land on the right passages. Everything lives in a Pinecone vector index, and ingestion runs in
            parallel so a whole data room can go in at once.
          </Stage>
          <Stage n="2" title="Simulated negotiations">
            Two agents, one per company, are seeded with the case and the retrieved precedents, then negotiate. Specter
            runs 100 of these rollouts in parallel, each with different strategies and personalities, and evaluates every
            trajectory for how it ended, the risks it ran and the openings it found. Together they form a catalogue of moves
            that worked and moves that didn&rsquo;t.
          </Stage>
          <Stage n="3" title="The opposing counsel persona">
            The strongest patterns from the runs are distilled into a single persona: how it anchors, what it trades, and
            where it digs in. It&rsquo;s a tougher opponent than a model prompted cold, because it&rsquo;s already seen
            the negotiation go a hundred ways.
          </Stage>
          <Stage n="4" title="Live voice">
            The persona is loaded into OpenAI&rsquo;s Realtime voice API, hosted through Outspeed, so you can negotiate
            out loud, back and forth, until a deal is verbally agreed.
          </Stage>
        </div>
      </Section>

      <Section title="This version">
        <p className="text-sm leading-[22px] text-fg-soft">
          This is a 2026 redesign of the frontend. It runs entirely in your browser on a fictional sample case, the
          Granite Turbine × Ember Power merger, with no paid APIs behind it. Specter&rsquo;s side of the practice
          conversation is scripted from a sample run. Your microphone is real.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <Stage title="Listening to the mic">
            The microphone feeds a Web Audio analyser. Every frame, the loudness of the last few milliseconds is turned
            into decibels and mapped onto a 0–1 level, with a gate so room noise reads as silence.
            <Code>{`const rms = Math.sqrt(sum / samples.length);
const db = 20 * Math.log10(rms + 1e-8);
const level = (db - FLOOR_DB) / (CEIL_DB - FLOOR_DB); // -58 dB → 0, -16 dB → 1`}</Code>
          </Stage>
          <Stage title="Drawing the dither">
            The voice box is a canvas, redrawn every frame. The level rises fast and falls slowly, then shapes a
            raised-cosine dome centred on whoever has the floor. Each column is filled with square pixels through a 4×4
            Bayer matrix, so the beam is dense at the base and stipples out toward its crest.
            <Code>{`const dome = Math.abs(d) < 1 ? 0.5 + 0.5 * Math.cos(Math.PI * d) : 0;
const height = level * dome * maxRows;
lit = density > BAYER[(row & 3) * 4 + (col & 3)];`}</Code>
          </Stage>
          <Stage title="Speaking without a voice">
            When there&rsquo;s no microphone, Specter&rsquo;s lines still need to move the beam like speech. Each word is
            timed by its syllables, given an attack and a decay, stressed on longer words, and paused at punctuation, with
            a slight fall in energy over the sentence.
          </Stage>
        </div>

        <p className="mt-6 text-sm leading-[22px] text-fg-soft">
          Built with Next.js, React, TypeScript and Tailwind, and set in Liter. There are no animation libraries; the
          voice box is plain canvas and Web Audio.
        </p>
      </Section>

      <Section title="Credits">
        <p className="text-sm leading-[22px] text-fg-soft">
          Specter placed second at the Pear VC × OpenAI hackathon in October 2024. It was built by Aksh Garg, Michael
          Zhang, Evelyn Tran, Emily Tran and Kai Sempa. Kai designed and built the original frontend and did this
          redesign. The original code is on{" "}
          <a
            href={ORIGINAL_REPO}
            target="_blank"
            rel="noreferrer"
            className="text-fg underline decoration-line underline-offset-4 transition-colors hover:decoration-fg-soft"
          >
            GitHub
          </a>
          .
        </p>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="mb-4 text-sm font-medium">{title}</h2>
      {children}
    </section>
  );
}

function Stage({ n, title, children }: { n?: string; title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="flex items-baseline gap-2 text-sm font-medium">
        {n && <span className="font-mono text-[11px] text-muted">{n}</span>}
        {title}
      </p>
      <div className="mt-1.5 text-sm leading-[22px] text-fg-soft">{children}</div>
    </div>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="mt-3 overflow-x-auto rounded-xl bg-bg px-3.5 py-3 font-mono text-[12px] leading-5 text-fg-soft">
      <code>{children}</code>
    </pre>
  );
}

function Arrow() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden className="text-muted">
      <path d="M2 6h8M7 3l3 3-3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
