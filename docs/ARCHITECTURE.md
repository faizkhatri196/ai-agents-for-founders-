# FounderMind Architecture

FounderMind is built as a single Next.js (App Router) + TypeScript + Tailwind + Zod application deployable to the Vercel free tier.

## Pipeline & Dual Human Checkpoints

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

## Module Layout

- `lib/types.ts` — Zod schemas and TypeScript contracts.
- `lib/pipeline/ingest.ts` — Deterministic TXT/CSV/JSON/paste extraction, `SRC-xxx` / `EV-xxx` IDs, exact-duplicate removal.
- `lib/pipeline/verifier.ts` — Exact-substring quote verifier (`VERIFIED QUOTE` vs `AI INFERENCE`).
- `lib/pipeline/scoring.ts` — Deterministic 0–100 exploratory prioritization scoring.
- `lib/pipeline/gate.ts` — Human Gate lock enforcement and approved-findings filter.
- `lib/pipeline/timeSaved.ts` — `ESTIMATED` baseline vs `MEASURED` AI + review timers.
- `lib/llm/provider.ts` — Equal Access provider abstraction (`gemini`, `groq`, `ollama`, `demo`).
- `lib/llm/runner.ts` — Batched LLM calls with Zod validation and 1-retry recovery.
