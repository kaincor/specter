import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import type { ReactNode } from "react";
import pipelineDiagram from "@/assets/diagrams/pipeline.png";
import retrievalDiagram from "@/assets/diagrams/retrieval.png";
import simulationDiagram from "@/assets/diagrams/simulation.png";

export const metadata: Metadata = { title: "How it works" };

const BACKEND_REPO = "https://github.com/akshgarg7/Specter";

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

const LINK = "text-fg underline decoration-line underline-offset-4 transition-colors hover:decoration-fg-soft";

export default function HowItWorksPage() {
  return (
    <ScrollReveal className="max-w-3xl">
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
        <p className="font-mono text-[11px] text-muted">
          From the{" "}
          <a href={BACKEND_REPO} target="_blank" rel="noreferrer" className={LINK}>
            Specter README
          </a>
        </p>
        <Prose>
          <p className="mt-3">
            Specter is an AI powered web platform designed to help lawyers and legal professionals prepare for case
            negotiations by simulating potential outcomes. Users upload a case that they want to practice with in PDF
            format, which we can then cross reference against prior cases. All relevant information for the case is used
            to simulate multiple trajectories between an agent representing party A and an agent representing party B.
            Each of these trajectories forms a catalog of strategies that worked and didn&rsquo;t when negotiating and are
            used to initialize a persona for opposing counsel, one that is now much stronger and competent. This persona
            is then integrated with the GPT4 voice mode, which a lawyer at your firm can practice negotiating against,
            until a deal is verbally confirmed.
          </p>
        </Prose>

        <Diagram src={pipelineDiagram} alt="Chatbot infrastructure: past cases and the current case feed RAG, which seeds 100 trajectories that build an intelligent opponent persona, which becomes a voice bot for opposing counsel that you negotiate against." />

        <Prose>
          <Heading>High Level Overview</Heading>
          <p>At a high level, it involves three steps:</p>
          <ol className="list-decimal">
            <li>
              Integrating with information from past cases and the current case to retrieve relevant information about
              the case using past precedent.
            </li>
            <li>
              Simulating 100 potential trajectories for negotiations between agent 1 (representing company 1) and agent 2
              (representing company 2). These trajectories then are used to create an intelligent AI persona that can
              think of more complex use cases.
            </li>
            <li>
              The persona is fed into the Chat GPT voice endpoint to initialize it. Then the voice agent takes the stance
              of opposing counsel and negotiates against you.
            </li>
          </ol>

          <Heading>RAG Engine</Heading>
          <ul className="list-disc">
            <li>
              Our RAG Engine uses a <strong>contextual summary</strong> approach pioneered by Anthropic, which allows for more efficient and
              accurate extraction of legal precedents, outcomes, strategies, and tactics relevant to the current
              negotiation.
            </li>
            <li>
              All information is stored in a pinecone vector database. The allows easy retrieval of facts about the case.
              This approach ensures that the AI persona is well-informed and capable of simulating realistic negotiation
              scenarios.
            </li>
          </ul>
        </Prose>

        <Diagram src={retrievalDiagram} alt="RAG engine: documents are split into chunks, each chunk is put in context of its document by GPT-4o mini with prefix caching, embedded with text-embedding-small and uploaded to Pinecone, with every stage run by a parallelization engine." />

        <Prose>
          <Heading>Simulation Infrastructure</Heading>
          <ul className="list-disc">
            <li>
              <strong>Agent 1 vs. Agent 2 Dynamics:</strong> Two agents, one representing each party (company 1 and
              company 2), simulate a wide range of potential negotiation pathways (trajectories). Each agent leverages the
              retrieved case information and applies different negotiation strategies to explore possible outcomes.
            </li>
            <li>
              <strong>Parallel Simulations:</strong> The system generates and runs 100 potential negotiation trajectories
              in parallel, covering various tactics, strategies, and outcomes. This large-scale simulation allows the tool
              to map out a diverse set of negotiation outcomes, enabling lawyers to visualize different ways the
              negotiation could unfold.
            </li>
            <li>
              <strong>Trajectory Evaluation:</strong> Each trajectory is analyzed for potential success, risks, and
              opportunities, helping the lawyer prepare for a wide array of negotiation moves, counter-moves, and final
              outcomes.
            </li>
          </ul>
        </Prose>

        <Diagram src={simulationDiagram} alt="Zooming in on what each simulation does: agent 1 and agent 2 take turns negotiating with context on the current case and relevant past ones until they reach consensus, and the catalog of runs feeds the opposing counsel persona." />

        <Prose>
          <Heading>Intelligent AI Persona Creation</Heading>
          <ul className="list-disc">
            <li>
              <strong>Persona Synthesis:</strong> After running the 100 trajectories, the system synthesizes the knowledge
              gained from the simulations into an intelligent AI persona. This persona embodies the thought process,
              strategies, and negotiation stances of an experienced opponent, enabling more nuanced and sophisticated
              interactions during practice negotiations.
            </li>
            <li>
              <strong>Adaptive Responses:</strong> The AI persona is designed to adapt to different negotiation styles and
              react dynamically to the user&rsquo;s inputs, helping the lawyer refine their tactics in real-time.
            </li>
          </ul>

          <Heading>Voice Bot Integration (Chat GPT Voice Endpoint)</Heading>
          <ul className="list-disc">
            <li>
              <strong>Natural Language Interaction:</strong> Once the intelligent persona is generated, it is integrated
              into a voice bot powered by the Chat GPT voice endpoint. This allows the user to interact with the agent in a
              natural, conversational manner, simulating a real negotiation scenario with opposing counsel.
            </li>
            <li>
              <strong>Realistic Back-and-Forth Negotiations:</strong> The voice bot, representing opposing counsel,
              negotiates against the user. It simulates pressure tactics, alternative offers, counterarguments, and other
              elements that a lawyer would face in real-world negotiations, offering a highly immersive preparation
              experience.
            </li>
          </ul>

          <Heading>Get Started:</Heading>
          <ol className="list-decimal">
            <li>
              <strong>Clone:</strong> Clone the{" "}
              <a href={BACKEND_REPO} target="_blank" rel="noreferrer" className={LINK}>
                repo
              </a>
            </li>
            <li>
              <strong>Requirements:</strong> <InlineCode>pip install -r requirements.txt</InlineCode>
            </li>
            <li>
              <strong>API Keys:</strong> Add OpenAI and Pinecone Keys in .env
            </li>
            <li>
              <strong>Host backend:</strong> <InlineCode>python server.py</InlineCode> from root folder
            </li>
            <li>
              <strong>Host frontend:</strong> Navigate to UI/specter, and run <InlineCode>npm run dev</InlineCode>
            </li>
          </ol>

          <Heading>Credits</Heading>
          <ul className="list-disc">
            <li>Frontend based on Harvey.ai</li>
            <li>Voice API based on OpenAI&rsquo;s ChatGPT Voice Endpoint</li>
            <li>Voice API hosted on outspeed.</li>
            <li>A LOT of help from Cursor :)</li>
          </ul>
        </Prose>
      </Section>

      <Section title="This demo">
        <p className="text-sm leading-[22px] text-fg-soft">
          This demo runs entirely in your browser on a fictional sample case, the Granite Turbine × Ember Power merger,
          so you can try it without any API keys. Specter&rsquo;s side of the practice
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
            The voice box is a remix of the dither look from{" "}
            <a href="https://libraries.dev/voice" target="_blank" rel="noreferrer" className={LINK}>
              Voice Glow
            </a>{" "}
            by Jakub Antalik. Seven soft lobes of colour rise from the bottom edge and slide sideways as the voice comes
            in. The glow is sampled on a grid, and a 4×4 Bayer matrix decides which cells light up, so it&rsquo;s dense at
            the base and scatters toward the top. Each cell is a slanted parallelogram, cut at the angle of the Specter
            mark.
            <Code>{`const v = Math.min(1, Math.pow(glow, 0.65) * 1.15);
const lit = v >= BAYER[(row & 3) * 4 + (col & 3)] * 0.92 + 0.03;
if (lit) drawCell(x, y, size); // the slanted Specter cell`}</Code>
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

      <Section title="Team">
        <p className="text-sm leading-[22px] text-fg-soft">
          Specter placed second at the Pear VC × OpenAI hackathon. It was built by Aksh Garg, Michael Zhang, Evelyn
          Tran, Emily Tran and Kai Sempa, with design and frontend by Kai. The backend and retrieval engine are on{" "}
          <a
            href={BACKEND_REPO}
            target="_blank"
            rel="noreferrer"
            className={LINK}
          >
            GitHub
          </a>
          .
        </p>
      </Section>
    </ScrollReveal>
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
    <div data-reveal className="rounded-2xl border border-line bg-surface p-4">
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

/** Body copy for the README sections: lists, headings and spacing in one place. */
function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 text-sm leading-[22px] text-fg-soft [&_li]:pl-1 [&_ol]:flex [&_ol]:flex-col [&_ol]:gap-2 [&_ol]:pl-5 [&_strong]:font-medium [&_strong]:text-fg [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:pl-5">
      {children}
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <h3 className="mt-5 text-sm font-medium text-fg first:mt-0">{children}</h3>;
}

function InlineCode({ children }: { children: string }) {
  return <code className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-[12px] text-fg">{children}</code>;
}

/** A diagram that opens at full size, since the labels are small at column width. */
function Diagram({ src, alt }: { src: StaticImageData; alt: string }) {
  return (
    <a
      href={src.src}
      target="_blank"
      rel="noreferrer"
      data-reveal
      className="group relative my-8 block"
    >
      <Image src={src} alt={alt} sizes="(min-width: 768px) 768px, 100vw" className="h-auto w-full" />
      <span className="absolute right-3 bottom-3 rounded-full border border-white/5 bg-surface/80 px-2.5 py-1 text-[11px] text-fg-soft opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
        Open full size
      </span>
    </a>
  );
}
