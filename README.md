# Specter

Negotiation prep for lawyers. You bring the case, Specter finds the precedents that look like it, plays the negotiation out against itself, then sits across the table from you as opposing counsel.

Specter placed **2nd at the Pear VC × OpenAI hackathon**. This repo is its frontend, set up to run entirely in the browser on a fictional sample case so anyone can try it without API keys. The backend and retrieval engine are at [github.com/akshgarg7/Specter](https://github.com/akshgarg7/Specter).

**Try it:** [specter-ten-teal.vercel.app](https://specter-ten-teal.vercel.app)

## How it works

![Past cases and the current case feed retrieval, which seeds 100 simulated negotiations that build an opposing counsel persona you negotiate against by voice](src/assets/diagrams/pipeline.png)

1. **Precedent retrieval.** Case files are split into chunks, and every chunk gets a short summary of where it sits in its document before it's embedded, so searches land on the right passages. Everything lives in Pinecone, and ingestion runs in parallel.

   ![Documents are chunked, each chunk is put in context of its document, embedded and uploaded to Pinecone, with every stage run in parallel](src/assets/diagrams/retrieval.png)

2. **Simulated negotiations.** Two agents, one per company, negotiate 100 times in parallel with different strategies, and each run is evaluated for how it went.

   ![Two agents take turns negotiating with context on the current case and relevant past ones until they reach consensus](src/assets/diagrams/simulation.png)

3. **An opposing counsel persona.** What worked across those runs is distilled into a single opponent: how it anchors, what it trades and where it digs in.

4. **Live voice.** The persona is put on a voice line through OpenAI's Realtime API, hosted on Outspeed, so you can negotiate out loud until a deal is agreed.

## Screens

| Screen | What it does |
| --- | --- |
| How it works | How to use Specter and what's happening behind it |
| Upload | The case, its documents and the most relevant precedents |
| Run status | Simulated negotiation runs (in progress) |
| View runs | Transcripts and what worked (in progress) |
| Practice | A negotiation against Specter, with a live transcript and a voice visualiser |

The sample matter is a fictional merger between Granite Turbine Industries and Ember Power Systems. You represent EPS. Every company, person and figure in it is made up.

## The voice visualiser

Practice is built around a dithered voice visualiser, drawn on a canvas with no animation libraries. It's a remix of the dither look from [Voice Glow](https://libraries.dev/voice) by Jakub Antalik (MIT), with its square pixels swapped for a slanted cell cut at the same angle as the Specter mark.

- **Listening:** the microphone feeds a Web Audio analyser. Each frame, the loudness is turned into decibels and mapped onto a 0–1 level, with a gate so room noise reads as silence. Audio never leaves the browser.
- **Drawing:** seven soft lobes of colour rise from the bottom edge and slide sideways as the voice comes in, with a bright line riding their crest. The glow is sampled on a grid, and each cell is switched on or off by a 4×4 Bayer matrix, so it's dense at the base and scatters toward the top. While Specter is thinking, the lobes gather into one beam that sweeps side to side.
- **Without a mic:** Specter's lines still move it like speech. Each word is timed by its syllables, given an attack and a decay, stressed on longer words and paused at punctuation.

In this demo, Specter's replies are scripted from a sample run. The mic drives the visualiser and reveals your own lines as you read them.

## Team

- [Aksh Garg](https://github.com/akshgarg7)
- Michael Zhang
- Evelyn Tran
- Emily Tran
- Kai Ssempa, design and frontend

## Running it

```bash
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000).

Built with Next.js, React, TypeScript and Tailwind CSS, and set in [Liter](https://fonts.google.com/specimen/Liter).
