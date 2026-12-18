# FounderMind — 3-Minute Demo Script (HETIC 2026)

## 0:00 – 0:35 | The Founder Problem & Landing Page
- Open `/` ("Turn customer conversations into evidence-backed decisions.").
- **Say**: "Early-stage founders spend ~8 hours manually reading interview notes—and still fall for confirmation bias. Generic chatbots make it worse by inventing quotes and agreeing with the founder. FounderMind is an evidence-driven decision agent on free-tier AI that enforces human judgment."
- Click **Load Synthetic Solar Demo (Zero Keys)**.

## 0:35 – 1:25 | Evidence, Verifier & Assumption Challenger (`/evidence`)
- Point out the top bar: `17 Unique Statements`, `1 Exact Duplicate Removed`, `Rejected by verifier: 0` (explain how any unverified LLM quote is deterministically dropped).
- Scroll to **Assumption Challenger**:
  - Assumption: *"Small solar installation companies primarily need automated customer follow-ups."*
  - Classification: **Contradicted** (2 supporting micro-shops vs. 5 contradicting operators).
  - Highlight the **Devil's Advocate** box and the **VERIFIED QUOTE** vs **AI INFERENCE** badges.
- Show the **Exploratory Score** breakdown (`CL-001: Field Crew Coordination` = 88/100) and note the explicit label: *"Exploratory prioritization aid, not validated market demand."*

## 1:25 – 2:20 | Mandatory Human Gate (`/gate`)
- Click **Proceed to Human Gate**. Point out the banner: **"AI proposes. You decide."**
- Demonstrate the lock: *"Experiment generation is locked until every finding is decided."*
- **Key Demo Moment (Overruling & Rejecting)**:
  - On `CL-001` (Field Crew Coordination): click **Accept** and add note *"Confirmed by 6 operators."*
  - On `CL-002` (Inspection & Billing Delays): click **Edit**, refine the wording to focus on *"missing grounding photos delaying second-draw invoicing"*, and save.
  - On `CL-003` (Sales Quote Follow-Up): click **Reject** with note *"Overruling — micro-shop segment too small and low willingness to pay."*
  - On `ASM-001`: click **Accept** (acknowledging the assumption is contradicted).
- Now the gate unlocks. Click **Generate Experiment (Approved Findings Only)**.

## 2:20 – 3:00 | Experiment, Time-Saved & Final Decision (`/brief`)
- Show the **7 neutral, non-leading interview questions** generated strictly from the accepted/edited findings (excluding the rejected cluster).
- Show the **Time-Saved Report**: **ESTIMATED** 8h manual baseline vs. **MEASURED** AI + Human Review timers.
- Select **PIVOT**, write 1–2 sentences of reasoning, and click **Save Founder Decision** — proving the founder, not the AI, owns the final call.
