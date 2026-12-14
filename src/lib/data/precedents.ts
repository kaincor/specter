// Fictional precedents written for the demo. Any resemblance to real deals is accidental.

export type Precedent = {
  id: PrecedentId;
  name: string;
  year: number;
  holding: string;
  relevance: number; // 0–1, how closely retrieval matched it to the sample case
  tags: string[];
};

export type PrecedentId = "halvorsen" | "corvane" | "brightwater" | "talon" | "kestrel";

export const precedents: Record<PrecedentId, Precedent> = {
  halvorsen: {
    id: "halvorsen",
    name: "Halvorsen Grid / Northline Storage",
    year: 2021,
    holding:
      "Equity set on trailing revenue at 58 / 42, with a three-year earn-out tied to storage revenue that could move the smaller party up to 4 points.",
    relevance: 0.93,
    tags: ["equity split", "earn-out"],
  },
  brightwater: {
    id: "brightwater",
    name: "Brightwater Utilities / Ostrander Battery",
    year: 2022,
    holding:
      "The smaller party's patent portfolio was valued as a separate line item, lifting its share by 6 points over a revenue-only split.",
    relevance: 0.89,
    tags: ["IP valuation", "equity split"],
  },
  corvane: {
    id: "corvane",
    name: "Corvane Energy / Lumen Cell",
    year: 2019,
    holding:
      "A co-CEO structure was unwound after 14 months following integration disputes; the acquirer's CEO took sole control.",
    relevance: 0.84,
    tags: ["leadership", "co-CEO"],
  },
  talon: {
    id: "talon",
    name: "Talon Wind / Meridian Power",
    year: 2020,
    holding:
      "The target's CEO became President with two board seats and a formal leadership review at the two-year mark.",
    relevance: 0.81,
    tags: ["leadership", "board seats"],
  },
  kestrel: {
    id: "kestrel",
    name: "Kestrel Turbines / Arclight Systems",
    year: 2023,
    holding:
      "Talks collapsed after both sides held a fixed split for three rounds; neither side offered a second issue to trade on.",
    relevance: 0.72,
    tags: ["walk-away", "deadlock"],
  },
};

export const precedentList = Object.values(precedents).sort((a, b) => b.relevance - a.relevance);
