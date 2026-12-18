# FounderMind

**Stop guessing. Start deciding with evidence.**  
An evidence-driven decision intelligence agent that turns customer interviews into verified problem clusters, challenges founder assumptions, and enforces a mandatory Human Judgment Gate before generating validation experiments.

- **Live Demo**: `https://foundermind.vercel.app` *(placeholder — deploy via Vercel checklist below)*
- **Competition**: AI Agents for Founders Challenge — HETIC 2026
- **License**: MIT

> "FounderMind doesn't make decisions for founders. It makes sure founders understand the evidence before making decisions."

## Screenshots

- `[Screenshot Placeholder: Landing & Workspace 7-Stage Pipeline Stepper]`
- `[Screenshot Placeholder: Evidence & Assumption Challenger with Devil's Advocate]`
- `[Screenshot Placeholder: Mandatory Human Judgment Gate ("AI proposes. You decide.")]`
- `[Screenshot Placeholder: Decision Brief, 7 Neutral Questions & Time-Saved Report]`

## Test for Free in 60 Seconds (Zero Keys Needed)

1. Clone and start the app locally (`npm install && npm run dev`) or open the live deployment.
2. Click **Load Synthetic Solar Demo (Zero Keys)** on the landing page or in `/workspace`.
3. Inspect the verified quotes, `Contradicted` assumption classification, and Devil's Advocate case in `/evidence`.
4. Review and decide every finding at `/gate` (`ACCEPT`, `EDIT`, `REJECT`, `INSUFFICIENT_EVIDENCE`, or `REQUEST_MORE_RESEARCH`) to unlock experiment generation.
5. Generate the 7 neutral interview questions, inspect the `ESTIMATED` vs. `MEASURED` Time-Saved report, and record your final `GO` / `PIVOT` / `KILL` verdict in `/brief`.

## Key Features

- **Deterministic Ingestion & Deduplication (`lib/pipeline/ingest.ts`)**: Parses `.txt`, `.csv`, `.md`, `.json`, and pasted interview notes; assigns `SRC-xxx` and `EV-xxx` IDs; removes exact duplicates deterministically.
- **Zero-Hallucination Quote Verifier (`lib/pipeline/verifier.ts`)**: Every LLM quote must be an exact substring of an ingested source (normalizing whitespace only). Unverified quotes are dropped and counted in a visible `Rejected by verifier: N` badge.
- **Assumption Challenger + Devil's Advocate**: Evaluates 1–3 founder assumptions against verified evidence, surfaces contradicting quotes, flags confirmation bias, and builds the strongest evidence-only argument against each assumption.
- **Explainable Deterministic Scoring (`lib/pipeline/scoring.ts`)**: Component-by-component scoring (Frequency, Severity, Urgency, Evidence Quality, Contradiction Penalty) labeled *"Exploratory prioritization aid, not validated market demand"*.
- **Mandatory Human Judgment Gate (`app/gate/page.tsx`)**: *"AI proposes. You decide."* Experiment generation stays locked until every finding has an explicit human decision.
- **Time-Saved Measurement (`lib/pipeline/timeSaved.ts`)**: Visibly separates **ESTIMATED** manual baseline (default 8h) from **MEASURED** AI processing and human review timers.

## Architecture

```mermaid
flowchart TD
    U[Founder Input: Interviews + 1-3 Assumptions] --> I[1. Deterministic Ingest & Dedupe]
    I --> E[2. Extract SRC-xxx & EV-xxx Statements]
    E --> L1[3-4. Batched Free-Tier LLM: Cluster + Assumption Challenger]
    L1 --> V[Deterministic Exact-Substring Quote Verifier]
    V -->|Drops fabricated quotes| S[Deterministic Component Scoring]
    S --> HG1{5. HUMAN GATE 1: AI proposes. You decide.}
    HG1 -->|Pending decisions| HG1
    HG1 -->|All decided: ACCEPT / EDIT / REJECT| L2[6. Experiment Generator: Approved Findings Only]
    L2 --> HG2{7. HUMAN GATE 2: Founder Final Go / Pivot / Kill}
    HG2 --> B[Decision Brief & Time-Saved Report]
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full details.

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4 (Linear/Notion-inspired UI + print-to-PDF stylesheet)
- **Validation**: Zod schemas for all pipeline and LLM boundaries
- **Testing**: Vitest (unit tests for ingest, verifier, scoring, gate, time-saved, and provider)

## Install, Run & Test

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Configure free-tier keys for live runs
cp .env.example .env.local
# Add GEMINI_API_KEY or GROQ_API_KEY, OR run Ollama locally:
# ollama serve && ollama pull qwen3:4b

# 3. Run unit tests
npm test

# 4. Run production build
npm run build

# 5. Start development server
npm run dev
```

## Equal Access AI Policy

FounderMind runs strictly on free-tier providers or locally—never on paid OpenAI or Claude runtime APIs, and with zero silent fallbacks:
- **Cached Demo** (`demo`): Zero keys required; replays `data/sample-run.json` on `data/synthetic-solar-interviews.json`.
- **Google Gemini Flash** (`gemini`): Free tier via Google AI Studio (`GEMINI_API_KEY`).
- **Groq** (`groq`): Free tier via Groq Console (`GROQ_API_KEY`).
- **Ollama Local** (`ollama`): 100% local (`qwen3:4b` default).

## AI-Assisted Building Declaration

This project was built using **Antigravity** and **Claude** as AI-assisted engineering tools for the HETIC 2026 hackathon. See [docs/AI_DISCLOSURE.md](docs/AI_DISCLOSURE.md) for full runtime and development disclosures.

## License

MIT — see [LICENSE](LICENSE).
