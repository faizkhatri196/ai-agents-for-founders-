# Human Judgment Architecture

FounderMind is designed around one core principle: **AI should improve founder judgment, not replace it.**

## Why a Mandatory Human Gate?

Early-stage product decisions fail when founders outsource synthesis to a chatbot and treat plausible-sounding summaries as market truth. FounderMind enforces two explicit human checkpoints:

1. **Human Gate 1 (`/gate`) — Finding-by-Finding Review**:
   - Banner: *"AI proposes. You decide."*
   - Nothing auto-approves.
   - For every cluster and assumption analysis, the founder sees the AI finding, verified supporting and contradicting quotes, confidence level, and explicit limitations.
   - The founder must choose one of five actions: `ACCEPT`, `REJECT`, `EDIT`, `INSUFFICIENT_EVIDENCE`, or `REQUEST_MORE_RESEARCH`.
   - Every decision logs the original AI finding, the human decision, any edited text, an optional note, and an ISO timestamp.
   - Experiment generation stays **locked** until 100% of findings are decided, and uses **only** `ACCEPT` or `EDIT` findings.

2. **Human Gate 2 (`/brief`) — Final Go / Pivot / Kill Verdict**:
   - Only the founder can select `GO`, `PIVOT`, or `KILL` and must provide written reasoning (minimum 20 characters).
   - The AI never outputs a Go/Pivot/Kill recommendation.
