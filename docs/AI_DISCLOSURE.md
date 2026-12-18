# AI Disclosure Statement

## 1. Runtime Models & Free-Tier Compliance

FounderMind complies with the **HETIC 2026 Equal Access AI Policy**. No paid OpenAI, paid Claude, or paid inference APIs are used at runtime, and there is no silent fallback to paid services.

| Provider ID | Model | Role in Pipeline | Plan / Cost |
| :--- | :--- | :--- | :--- |
| `gemini` | `gemini-2.5-flash` | Semantic clustering, assumption comparison, neutral experiment generation | Google AI Studio Free Tier (\$0) |
| `groq` | `llama-3.3-70b-versatile` | Semantic clustering, assumption comparison, neutral experiment generation | Groq Free Tier (\$0) |
| `ollama` | `qwen3:4b` | 100% local inference alternative | Local Open-Weight (\$0) |
| `demo` | `cached-sample-run-v1` | Deterministic replay of `data/sample-run.json` | Zero-key offline (\$0) |

## 2. Calls & Token Budget Per Analysis

- **Call 1 (`POST /api/analyze`)**: Batched Problem Clustering + Assumption Challenger (~1,400–2,500 prompt tokens, ~800–1,200 completion tokens).
- **Call 2 (`POST /api/experiment`)**: Neutral Validation Experiment generation from human-approved findings only (~600–1,000 prompt tokens, ~500–800 completion tokens).
- **Deterministic Stages (0 LLM tokens)**: File parsing, statement splitting, `SRC-xxx`/`EV-xxx` ID assignment, exact deduplication, quote substring verification, component scoring, timer tracking, and Human Gate state.

## 3. Epistemic Labeling

- **VERIFIED QUOTE**: Exact substring verified deterministically against ingested source text.
- **AI INFERENCE**: LLM-generated synthesis, cluster summary, or assumption classification.
- **UNKNOWN**: Missing evidence explicitly flagged by the system.

## 4. Development Tooling Disclosure

This project was engineered using **Antigravity** and **Claude** as AI-assisted software development tools during the HETIC 2026 hackathon build window. All architecture, verification logic, deterministic scoring, tests, and documentation were reviewed and validated via automated unit tests and live execution.
