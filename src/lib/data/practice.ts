import type { PrecedentId } from "./precedents";

export type Speaker = "counsel" | "you";

export type Move = {
  label: string;
  why: string;
  citations: { precedent: PrecedentId; point: string }[];
  confidence: number; // 0–1
};

export type Turn = {
  id: string;
  speaker: Speaker;
  text: string;
  move?: Move; // opposing counsel's reasoning
  coaching?: string; // a note on why your scripted line works
};

export const persona = {
  name: "Specter",
  role: "AI opposing counsel, arguing for Granite Turbine Industries",
  style:
    "Anchors high and argues from revenue. Concedes only in exchange for structure, and uses failed deals to shut down ideas it doesn't like.",
  learnedFrom: "Strongest strategies across 8 simulated runs",
};

export const practiceScript: Turn[] = [
  {
    id: "t1",
    speaker: "counsel",
    text: "Thanks for making the time. I'll be direct: GTI is ready to move at sixty forty, with our CEO leading the combined company. That's where the revenue sits.",
    move: {
      label: "Anchor high",
      why: "Opens at the strongest number GTI can defend and ties it to trailing revenue, the one metric that clearly favours GTI. Naming the number first sets the range for everything after.",
      citations: [
        { precedent: "halvorsen", point: "A revenue-based split is a recognised starting point for a deal this size." },
      ],
      confidence: 0.82,
    },
  },
  {
    id: "t2",
    speaker: "you",
    text: "We hear the revenue argument, but trailing revenue undervalues where EPS is going. Storage grew thirty four percent last year, and we hold forty one patents GTI doesn't.",
    coaching: "Move the conversation off trailing revenue and onto growth and IP, where EPS is stronger.",
  },
  {
    id: "t3",
    speaker: "counsel",
    text: "Growth is a forecast. Revenue is a fact. But I take the point on the patents. If we valued the storage IP on its own, what number are you thinking?",
    move: {
      label: "Concede the frame, ask for a number",
      why: "Granting the patent point keeps Specter credible, but it makes EPS name the number. Whoever names a number now carries the burden of justifying it.",
      citations: [
        { precedent: "brightwater", point: "Patents valued separately lifted the smaller party by 6 points." },
      ],
      confidence: 0.74,
    },
  },
  {
    id: "t4",
    speaker: "you",
    text: "Valued separately, the patents justify at least six points. That puts us at fifty five forty five.",
    coaching: "Tie the number to the precedent rather than to what feels fair.",
  },
  {
    id: "t5",
    speaker: "counsel",
    text: "Fifty five is a long way from sixty. I could see fifty eight forty two if part of it comes as an earn-out on storage revenue over three years. If your growth is real, you'll get there.",
    move: {
      label: "Conditional concession",
      why: "Turns EPS's own growth claim into the payment mechanism. EPS can't reject an earn-out without undercutting the argument it just made.",
      citations: [
        { precedent: "halvorsen", point: "Earn-out on storage revenue, worth up to 4 points over three years." },
      ],
      confidence: 0.79,
    },
  },
  {
    id: "t6",
    speaker: "you",
    text: "We can work with an earn-out, but leadership matters as much as the split. We'd want co-CEOs for the first two years.",
    coaching: "Bring in a second issue to trade on instead of conceding on equity alone.",
  },
  {
    id: "t7",
    speaker: "counsel",
    text: "I'd push back on co-CEOs. Corvane and Lumen unwound theirs inside fourteen months. What about your CEO as President, two board seats, and a review at year two?",
    move: {
      label: "Refuse with an alternative",
      why: "Rejects co-CEOs with a failure everyone in the room knows, then offers a structure that has worked before, so the no arrives with a yes attached.",
      citations: [
        { precedent: "corvane", point: "Co-CEO structure unwound after 14 months." },
        { precedent: "talon", point: "President role, two board seats, review at two years." },
      ],
      confidence: 0.86,
    },
  },
  {
    id: "t8",
    speaker: "you",
    text: "President and two board seats, with the earn-out, at fifty seven forty three. That's where we can close.",
    coaching: "Package the issues: give up co-CEOs in exchange for a better split.",
  },
  {
    id: "t9",
    speaker: "counsel",
    text: "Fifty seven forty three, President plus two seats, earn-out over three years. I'll take that to my board tonight. I think we have a deal.",
    move: {
      label: "Close and restate terms",
      why: "Accepts inside GTI's range and restates every term out loud so nothing can be reopened later. Holding out risks a deadlock that kills the deal.",
      citations: [
        { precedent: "kestrel", point: "Talks collapsed when neither side offered a second issue." },
      ],
      confidence: 0.77,
    },
  },
];

export const practiceOutcome = {
  split: "57 / 43",
  verdict: "Inside your target range",
  terms: ["EPS CEO becomes President", "Two EPS board seats", "Three-year storage earn-out", "Leadership review at year two"],
};
