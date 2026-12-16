# Specter

Negotiation prep for lawyers. You bring the case, Specter finds the precedents that look like it, plays the negotiation out against itself, then sits across the table from you as opposing counsel.

Specter placed **2nd at the Pear VC × OpenAI hackathon**. This repo is its frontend, set up to run entirely in the browser on a fictional sample case so anyone can try it without API keys. The backend and retrieval engine are at [github.com/akshgarg7/Specter](https://github.com/akshgarg7/Specter).

**Try it:** [specter-ten-teal.vercel.app](https://specter-ten-teal.vercel.app)

![Past cases and the current case feed retrieval, which seeds 100 simulated negotiations that build an opposing counsel persona you negotiate against by voice](src/assets/diagrams/pipeline.png)

## High Level Overview

At a high level, it involves three steps:

1. Integrating information from past cases and the current case to retrieve relevant information about the case using past precedent.
2. Simulating 100 potential trajectories for negotiations between agent 1 (representing company 1) and agent 2 (representing company 2). These trajectories are then used to create an intelligent AI persona that can think through more complex cases.
3. The persona is fed into the ChatGPT voice endpoint to initialize it. The voice agent then takes the stance of opposing counsel and negotiates against you.

## RAG Engine

- Our RAG engine uses a **contextual summary** approach pioneered by Anthropic, which allows for more efficient and accurate extraction of legal precedents, outcomes, strategies and tactics relevant to the current negotiation.
- All information is stored in a Pinecone vector database. This allows easy retrieval of facts about the case, and ensures the AI persona is well informed and capable of simulating realistic negotiation scenarios.

![Documents are chunked, each chunk is put in context of its document, embedded and uploaded to Pinecone, with every stage run in parallel](src/assets/diagrams/retrieval.png)

## Simulation Infrastructure

- **Agent 1 vs. Agent 2 dynamics:** Two agents, one representing each party (company 1 and company 2), simulate a wide range of potential negotiation pathways (trajectories). Each agent draws on the retrieved case information and applies different negotiation strategies to explore possible outcomes.
- **Parallel simulations:** The system generates and runs 100 potential negotiation trajectories in parallel, covering various tactics, strategies and outcomes. This maps out a diverse set of outcomes, so lawyers can see the different ways the negotiation could unfold.
- **Trajectory evaluation:** Each trajectory is analyzed for potential success, risks and opportunities, helping the lawyer prepare for a wide array of moves, counter-moves and final outcomes.

![Two agents take turns negotiating with context on the current case and relevant past ones until they reach consensus](src/assets/diagrams/simulation.png)

## Intelligent AI Persona Creation

- **Persona synthesis:** After running the 100 trajectories, the system synthesizes what it learned into an intelligent AI persona. This persona embodies the thought process, strategies and negotiation stances of an experienced opponent, making for more nuanced and sophisticated practice negotiations.
- **Adaptive responses:** The persona adapts to different negotiation styles and reacts to the user's inputs as they come, helping the lawyer refine their tactics in real time.

## Voice Bot Integration (ChatGPT Voice Endpoint)

- **Natural language interaction:** Once the persona is generated, it is put into a voice bot powered by the ChatGPT voice endpoint. The user talks with it naturally, as they would with opposing counsel in a real negotiation.
- **Realistic back and forth:** The voice bot, as opposing counsel, negotiates against the user. It applies pressure tactics, alternative offers, counterarguments and everything else a lawyer would face in a real negotiation.

The voice visualiser in this demo is remixed from [Voice Glow](https://libraries.dev/voice) by Jakub Antalik (MIT).

## Get Started

1. Clone: clone the [repo](https://github.com/akshgarg7/Specter)
2. Requirements: `pip install -r requirements.txt`
3. API keys: add OpenAI and Pinecone keys in `.env`
4. Host the backend: `python server.py` from the root folder
5. Host the frontend: navigate to `UI/specter` and run `npm run dev`

## Credits

- Frontend based on Harvey.ai
- Voice API based on OpenAI's ChatGPT voice endpoint
- Voice API hosted on Outspeed
- A lot of help from Cursor :)

## Team

- Aksh Garg
- Michael Zhang
- Evelyn Tran
- Emily Tran
- Kai Ssempa
