// Sample matter. Every company, person and figure here is fictional.

export const sampleCase = {
  id: "gti-eps-merger",
  title: "Granite Turbine × Ember Power merger",
  shortTitle: "GTI × EPS merger",
  client: {
    name: "Ember Power Systems",
    short: "EPS",
    role: "You represent EPS",
  },
  counterparty: {
    name: "Granite Turbine Industries",
    short: "GTI",
  },
  summary:
    "GTI and EPS are negotiating a merger to combine GTI's turbine business with EPS's grid-scale storage line. The open issues are the equity split and who leads the combined company.",
  facts: [
    { label: "GTI revenue", value: "$1.8B", note: "trailing twelve months" },
    { label: "EPS revenue", value: "$740M", note: "trailing twelve months" },
    { label: "EPS storage growth", value: "+34%", note: "year over year" },
    { label: "EPS storage patents", value: "41", note: "granted, none licensed to GTI" },
  ],
  positions: {
    gtiOpening: "60 / 40, GTI's CEO leads",
    epsTarget: "55 / 45, co-leadership",
    epsWalkAway: "58 / 42 without leadership protections",
  },
  documents: [
    { name: "Term sheet draft v3.pdf", size: "412 KB", pages: 14 },
    { name: "EPS patent schedule.xlsx", size: "88 KB", pages: 1 },
    { name: "Board memo on leadership.docx", size: "61 KB", pages: 4 },
  ],
  /** Starter questions for the practice room, each tied to one of the documents */
  askAbout: [
    { question: "What does section 4.2 of the term sheet actually commit EPS to on board seats?", source: "Term sheet draft v3.pdf" },
    { question: "Which of our 41 storage patents would GTI find hardest to design around?", source: "EPS patent schedule.xlsx" },
    { question: "Quiz me: what does the board memo say we give up if we accept a single CEO?", source: "Board memo on leadership.docx" },
  ],
} as const;

export type SampleCase = typeof sampleCase;
