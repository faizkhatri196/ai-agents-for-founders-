# Responsible AI & Limitations

## 1. Data & Privacy
- **Local-First Storage**: All uploaded documents, extracted statements, decisions, and briefs are stored in the user's browser `localStorage`.
- **In-Memory BYOK**: Optional free-tier API keys entered in `/settings` are held in browser memory only for the active session and are never persisted to disk.
- **Data Minimization**: Users can wipe all workspace data and session keys at any time using the **Delete all data** button.
- **No External Side Effects**: FounderMind never sends emails, posts to Slack/CRMs, or executes external actions.

## 2. Known Limitations
- **Cannot Validate Market Demand**: Interview frequency does not equal willingness to pay. Exploratory prioritization scores (0–100) are explicitly labeled *"Exploratory prioritization aid, not validated market demand"*.
- **Small-Sample Bias**: Early-stage customer interviews often suffer from selection bias. FounderMind surfaces missing evidence and confirmation-bias risks for every assumption.
- **Synthetic Demo Data**: The included solar installer dataset (`data/synthetic-solar-interviews.json`) is 100% synthetic and explicitly labeled `SYNTHETIC DEMO`.

## 3. Failure Cases & Safeguards
- **Fabricated Quotes**: Dropped deterministically by `lib/pipeline/verifier.ts` and surfaced via `Rejected by verifier: N`.
- **Malformed LLM JSON**: Triggers 1 automatic schema-guided retry; if it still fails, returns a clear error with Retry and Cached Demo fallback.
- **Provider Unavailable / Rate Limited**: Never silently falls back to a paid API. Displays exact remediation steps (e.g., `ollama serve`) and a one-click switch to Cached Demo.
